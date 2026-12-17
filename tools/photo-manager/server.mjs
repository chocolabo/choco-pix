#!/usr/bin/env node
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { URL } from "node:url";
import { randomUUID } from "node:crypto";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const IMAGE_ROOT = path.join(ROOT, "src", "images");
const DATA_FILE = path.join(ROOT, "src", "data", "photos.generated.json");
const UI_FILE = path.join(ROOT, "tools", "photo-manager", "index.html");
const FAVICON_FILE = path.join(ROOT, "public", "favicon.svg");
const PHOTOSWIPE_DIST = path.join(ROOT, "node_modules", "photoswipe", "dist");
const PHOTOSWIPE_ASSETS = new Map([
  ["/vendor/photoswipe.css", ["photoswipe.css", "text/css; charset=utf-8"]],
  ["/vendor/photoswipe-lightbox.esm.js", ["photoswipe-lightbox.esm.js", "text/javascript; charset=utf-8"]],
  ["/vendor/photoswipe.esm.js", ["photoswipe.esm.js", "text/javascript; charset=utf-8"]],
]);
const HOST = "127.0.0.1";
const PORT = Number(process.env.PHOTO_MANAGER_PORT || 4317);
let latestBulkUndo = null;
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

const json = (res, status, data) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
};
const safeRelative = (value) => {
  if (typeof value !== "string" || !value || value.includes("\\") || value.startsWith("/") || value.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid relative image path.");
  }
  return value;
};
const resolveImage = (relative) => {
  const full = path.resolve(IMAGE_ROOT, safeRelative(relative));
  if (!full.startsWith(IMAGE_ROOT + path.sep)) throw new Error("Path is outside the image directory.");
  if (!IMAGE_EXTENSIONS.has(path.extname(full).toLowerCase())) throw new Error("Unsupported image type.");
  return full;
};
async function listPhotos() {
  let photos;
  try { photos = JSON.parse(await fs.readFile(DATA_FILE, "utf8")); }
  catch (error) {
    if (error.code === "ENOENT") throw new Error("写真情報がありません。npm run manager を再実行してください。");
    throw error;
  }
  return photos.map((photo) => ({ ...photo, thumbnailUrl: "/image/" + encodeURIComponent(photo.path).replaceAll("%2F", "/") }));
}
async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new Error("Request body is too large.");
  }
  return JSON.parse(raw || "{}");
}
async function saveTags(body) {
  const fields = {};
  for (const [key, maxLength] of [["alt", 500], ["title", 200], ["description", 5000]]) {
    if (Object.hasOwn(body, key)) {
      if (typeof body[key] !== "string" || body[key].length > maxLength) throw new Error(key + " must be a string of at most " + maxLength + " characters.");
      fields[key] = body[key].trim();
    }
  }
  const relative = safeRelative(body.path);
  const imagePath = resolveImage(relative);
  const stat = await fs.stat(imagePath);
  if (!stat.isFile()) throw new Error("Image not found.");
  if (!Array.isArray(body.tags) || body.tags.length > 100) throw new Error("Invalid tags.");
  const tags = [...new Set(body.tags.map((tag) => {
    if (typeof tag !== "string") throw new Error("Tags must be strings.");
    const value = tag.normalize("NFKC").replace(/\s+/g, " ").trim();
    if (!value || value.length > 80) throw new Error("Tags must be 1–80 characters.");
    return value;
  }))];

  const metaPath = path.join(path.dirname(imagePath), "photos.meta.json");
  let meta = {};
  try {
    meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
    if (!meta || Array.isArray(meta) || typeof meta !== "object") throw new Error("Metadata root must be an object.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const fileName = path.basename(relative);
  const old = meta[fileName] && typeof meta[fileName] === "object" && !Array.isArray(meta[fileName]) ? meta[fileName] : {};
  meta[fileName] = {
    alt: Object.hasOwn(fields, "alt") ? fields.alt : (Object.hasOwn(old, "alt") ? old.alt : ""),
    title: Object.hasOwn(fields, "title") ? fields.title : (Object.hasOwn(old, "title") ? old.title : ""),
    description: Object.hasOwn(fields, "description") ? fields.description : (Object.hasOwn(old, "description") ? old.description : ""),
    tags,
    ...Object.fromEntries(Object.entries(old).filter(([key]) => !["alt", "title", "description", "tags"].includes(key))),
  };
  const tempPath = metaPath + ".tmp";
  await fs.writeFile(tempPath, JSON.stringify(meta, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  await fs.rename(tempPath, metaPath);
  return tags;
}


async function addTagToPhotos(body) {
  if (!Array.isArray(body.paths) || body.paths.length < 1 || body.paths.length > 500) {
    throw new Error("Select between 1 and 500 photos.");
  }
  const inputTags = Array.isArray(body.tags) ? body.tags : (typeof body.tag === "string" ? [body.tag] : []);
  if (inputTags.length < 1 || inputTags.length > 100 || inputTags.some((tag) => typeof tag !== "string")) {
    throw new Error("Enter between 1 and 100 tags.");
  }
  const tags = [...new Set(inputTags
    .flatMap((value) => value.normalize("NFKC").split(/[,，、\r\n]+/))
    .map((value) => value.replace(/\s+/g, " ").trim())
    .filter(Boolean))];
  if (!tags.length || tags.length > 100 || tags.some((tag) => tag.length > 80)) {
    throw new Error("Tags must contain 1–100 items of 1–80 characters.");
  }

  const paths = [...new Set(body.paths.map(safeRelative))];
  const groups = new Map();
  for (const relative of paths) {
    const imagePath = resolveImage(relative);
    const stat = await fs.stat(imagePath);
    if (!stat.isFile()) throw new Error("Image not found: " + relative);
    const metaPath = path.join(path.dirname(imagePath), "photos.meta.json");
    if (!groups.has(metaPath)) {
      let meta = {};
      try {
        meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
        if (!meta || Array.isArray(meta) || typeof meta !== "object") {
          throw new Error("Metadata root must be an object: " + metaPath);
        }
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      groups.set(metaPath, { meta, changed: false, items: [] });
    }
    groups.get(metaPath).items.push({ relative, fileName: path.basename(imagePath) });
  }

  const updated = [];
  const unchangedPaths = [];
  const undoItems = [];
  for (const [metaPath, group] of groups) {
    for (const item of group.items) {
      const hadEntry = Object.hasOwn(group.meta, item.fileName);
      const beforeEntry = hadEntry ? structuredClone(group.meta[item.fileName]) : null;
      const old = beforeEntry && typeof beforeEntry === "object" && !Array.isArray(beforeEntry)
        ? beforeEntry
        : {};
      const currentTags = Array.isArray(old.tags)
        ? [...new Set(old.tags.filter((value) => typeof value === "string").map((value) => value.trim()).filter(Boolean))]
        : [];
      const addedTags = tags.filter((tag) => !currentTags.includes(tag));
      if (!addedTags.length) {
        unchangedPaths.push(item.relative);
        continue;
      }
      if (currentTags.length + addedTags.length > 100) {
        throw new Error("A photo cannot have more than 100 tags: " + item.relative);
      }
      const updatedTags = [...currentTags, ...addedTags];
      const afterEntry = {
        alt: Object.hasOwn(old, "alt") ? old.alt : "",
        title: Object.hasOwn(old, "title") ? old.title : "",
        description: Object.hasOwn(old, "description") ? old.description : "",
        tags: updatedTags,
        ...Object.fromEntries(Object.entries(old).filter(([key]) => !["alt", "title", "description", "tags"].includes(key))),
      };
      group.meta[item.fileName] = afterEntry;
      group.changed = true;
      updated.push({ path: item.relative, tags: updatedTags, addedTags });
      undoItems.push({
        metaPath,
        fileName: item.fileName,
        path: item.relative,
        hadEntry,
        beforeEntry,
        afterEntry: structuredClone(afterEntry),
      });
    }
  }

  const staged = [];
  try {
    for (const [metaPath, group] of groups) {
      if (!group.changed) continue;
      const tempPath = metaPath + "." + process.pid + ".tmp";
      await fs.writeFile(tempPath, JSON.stringify(group.meta, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
      staged.push({ metaPath, tempPath });
    }
    for (const item of staged) {
      await fs.rename(item.tempPath, item.metaPath);
    }
  } catch (error) {
    await Promise.all(staged.map((item) => fs.rm(item.tempPath, { force: true })));
    throw error;
  }

  const undoToken = undoItems.length ? randomUUID() : null;
  if (undoToken) latestBulkUndo = { token: undoToken, items: undoItems };
  return { tags, updated, unchangedPaths, undoToken };
}


async function removeTagsFromPhotos(body) {
  if (!Array.isArray(body.paths) || body.paths.length < 1 || body.paths.length > 500) {
    throw new Error("Select between 1 and 500 photos.");
  }
  const inputTags = Array.isArray(body.tags) ? body.tags : (typeof body.tag === "string" ? [body.tag] : []);
  if (inputTags.length < 1 || inputTags.length > 100 || inputTags.some((tag) => typeof tag !== "string")) {
    throw new Error("Enter between 1 and 100 tags.");
  }
  const tags = [...new Set(inputTags
    .flatMap((value) => value.normalize("NFKC").split(/[,，、\r\n]+/))
    .map((value) => value.replace(/\s+/g, " ").trim())
    .filter(Boolean))];
  if (!tags.length || tags.length > 100 || tags.some((tag) => tag.length > 80)) {
    throw new Error("Tags must contain 1–100 items of 1–80 characters.");
  }

  const paths = [...new Set(body.paths.map(safeRelative))];
  const groups = new Map();
  for (const relative of paths) {
    const imagePath = resolveImage(relative);
    const stat = await fs.stat(imagePath);
    if (!stat.isFile()) throw new Error("Image not found: " + relative);
    const metaPath = path.join(path.dirname(imagePath), "photos.meta.json");
    if (!groups.has(metaPath)) {
      let meta = {};
      try {
        meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
        if (!meta || Array.isArray(meta) || typeof meta !== "object") {
          throw new Error("Metadata root must be an object: " + metaPath);
        }
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      groups.set(metaPath, { meta, changed: false, items: [] });
    }
    groups.get(metaPath).items.push({ relative, fileName: path.basename(imagePath) });
  }

  const updated = [];
  const unchangedPaths = [];
  const undoItems = [];
  for (const [metaPath, group] of groups) {
    for (const item of group.items) {
      const hadEntry = Object.hasOwn(group.meta, item.fileName);
      const beforeEntry = hadEntry ? structuredClone(group.meta[item.fileName]) : null;
      const old = beforeEntry && typeof beforeEntry === "object" && !Array.isArray(beforeEntry)
        ? beforeEntry
        : {};
      const currentTags = Array.isArray(old.tags)
        ? [...new Set(old.tags.filter((value) => typeof value === "string").map((value) => value.trim()).filter(Boolean))]
        : [];
      const removedTags = currentTags.filter((tag) => tags.includes(tag));
      if (!removedTags.length) {
        unchangedPaths.push(item.relative);
        continue;
      }
      const updatedTags = currentTags.filter((tag) => !tags.includes(tag));
      const afterEntry = {
        alt: Object.hasOwn(old, "alt") ? old.alt : "",
        title: Object.hasOwn(old, "title") ? old.title : "",
        description: Object.hasOwn(old, "description") ? old.description : "",
        tags: updatedTags,
        ...Object.fromEntries(Object.entries(old).filter(([key]) => !["alt", "title", "description", "tags"].includes(key))),
      };
      group.meta[item.fileName] = afterEntry;
      group.changed = true;
      updated.push({ path: item.relative, tags: updatedTags, removedTags });
      undoItems.push({
        metaPath,
        fileName: item.fileName,
        path: item.relative,
        hadEntry,
        beforeEntry,
        afterEntry: structuredClone(afterEntry),
      });
    }
  }

  const staged = [];
  try {
    for (const [metaPath, group] of groups) {
      if (!group.changed) continue;
      const tempPath = metaPath + "." + process.pid + ".remove.tmp";
      await fs.writeFile(tempPath, JSON.stringify(group.meta, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
      staged.push({ metaPath, tempPath });
    }
    for (const item of staged) {
      await fs.rename(item.tempPath, item.metaPath);
    }
  } catch (error) {
    await Promise.all(staged.map((item) => fs.rm(item.tempPath, { force: true })));
    throw error;
  }

  const undoToken = undoItems.length ? randomUUID() : null;
  if (undoToken) latestBulkUndo = { token: undoToken, items: undoItems };
  return { tags, updated, unchangedPaths, undoToken };
}

async function undoBulkTag(body) {
  const conflict = (message) => {
    const error = new Error(message);
    error.statusCode = 409;
    return error;
  };
  if (!latestBulkUndo || typeof body.undoToken !== "string" || body.undoToken !== latestBulkUndo.token) {
    throw conflict("一括Undoの対象がありません。別の一括操作で更新されたか、すでに取り消されています。");
  }

  const groups = new Map();
  for (const item of latestBulkUndo.items) {
    resolveImage(item.path);
    if (!groups.has(item.metaPath)) {
      let meta;
      try {
        meta = JSON.parse(await fs.readFile(item.metaPath, "utf8"));
      } catch {
        latestBulkUndo = null;
        throw conflict("対象のメタデータが見つからないため、安全に取り消せません。");
      }
      if (!meta || Array.isArray(meta) || typeof meta !== "object") {
        latestBulkUndo = null;
        throw conflict("対象のメタデータ形式が変更されているため、取り消せません。");
      }
      groups.set(item.metaPath, { meta, items: [] });
    }
    groups.get(item.metaPath).items.push(item);
  }

  // Validate every target before changing any metadata file.
  for (const [metaPath, group] of groups) {
    for (const item of group.items) {
      if (!Object.hasOwn(group.meta, item.fileName)
        || JSON.stringify(group.meta[item.fileName]) !== JSON.stringify(item.afterEntry)) {
        latestBulkUndo = null;
        throw conflict("一括操作後に対象写真の情報が変更されています。安全のため、Undoを中止しました。");
      }
    }
  }

  const restored = [];
  for (const group of groups.values()) {
    for (const item of group.items) {
      if (item.hadEntry) {
        group.meta[item.fileName] = structuredClone(item.beforeEntry);
      } else {
        delete group.meta[item.fileName];
      }
      const previousTags = item.beforeEntry && typeof item.beforeEntry === "object" && !Array.isArray(item.beforeEntry)
        && Array.isArray(item.beforeEntry.tags)
        ? item.beforeEntry.tags
        : [];
      restored.push({ path: item.path, tags: previousTags });
    }
  }

  const staged = [];
  try {
    for (const [metaPath, group] of groups) {
      const tempPath = metaPath + "." + process.pid + ".undo.tmp";
      await fs.writeFile(tempPath, JSON.stringify(group.meta, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
      staged.push({ metaPath, tempPath });
    }
    for (const item of staged) {
      await fs.rename(item.tempPath, item.metaPath);
    }
  } catch (error) {
    await Promise.all(staged.map((item) => fs.rm(item.tempPath, { force: true })));
    throw error;
  }

  latestBulkUndo = null;
  return { restored, restoredCount: restored.length };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://" + HOST + ":" + PORT);
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(await fs.readFile(UI_FILE, "utf8"));
      return;
    }

    if (req.method === "GET" && url.pathname === "/favicon.svg") {
      const stat = await fs.stat(FAVICON_FILE);
      if (!stat.isFile()) { json(res, 404, { error: "Not found" }); return; }
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Length": stat.size,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      });
      const stream = createReadStream(FAVICON_FILE);
      stream.on("error", () => { if (!res.headersSent) json(res, 404, { error: "Not found" }); else res.destroy(); });
      stream.pipe(res);
      return;
    }

    if (req.method === "GET" && PHOTOSWIPE_ASSETS.has(url.pathname)) {
      const [fileName, contentType] = PHOTOSWIPE_ASSETS.get(url.pathname);
      const assetPath = path.join(PHOTOSWIPE_DIST, fileName);
      const stat = await fs.stat(assetPath);
      if (!stat.isFile()) { json(res, 404, { error: "Not found" }); return; }
      res.writeHead(200, {
        "Content-Type": contentType,
        "Content-Length": stat.size,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      });
      createReadStream(assetPath).pipe(res);
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/photos") {
      json(res, 200, { photos: await listPhotos() });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/tags/bulk/undo") {
      if (req.headers.origin && req.headers.origin !== "http://" + HOST + ":" + PORT) {
        json(res, 403, { error: "Cross-origin requests are not allowed." });
        return;
      }
      const body = await readBody(req);
      const result = await undoBulkTag(body);
      json(res, 200, { ok: true, ...result });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/tags/bulk") {
      if (req.headers.origin && req.headers.origin !== "http://" + HOST + ":" + PORT) {
        json(res, 403, { error: "Cross-origin requests are not allowed." });
        return;
      }
      const body = await readBody(req);
      const result = await addTagToPhotos(body);
      json(res, 200, {
        ok: true,
        tags: result.tags,
        updated: result.updated,
        unchangedPaths: result.unchangedPaths,
        updatedCount: result.updated.length,
        unchangedCount: result.unchangedPaths.length,
        undoToken: result.undoToken,
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/tags/bulk/remove") {
      if (req.headers.origin && req.headers.origin !== "http://" + HOST + ":" + PORT) {
        json(res, 403, { error: "Cross-origin requests are not allowed." });
        return;
      }
      const body = await readBody(req);
      const result = await removeTagsFromPhotos(body);
      json(res, 200, {
        ok: true,
        tags: result.tags,
        updated: result.updated,
        unchangedPaths: result.unchangedPaths,
        updatedCount: result.updated.length,
        unchangedCount: result.unchangedPaths.length,
        undoToken: result.undoToken,
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/tags") {
      if (req.headers.origin && req.headers.origin !== "http://" + HOST + ":" + PORT) {
        json(res, 403, { error: "Cross-origin requests are not allowed." });
        return;
      }
      const body = await readBody(req);
      const tags = await saveTags(body);
      json(res, 200, { ok: true, tags, alt: body.alt, title: body.title, description: body.description });
      return;
    }
    if (req.method === "GET" && url.pathname.startsWith("/image/")) {
      const relative = decodeURIComponent(url.pathname.slice("/image/".length));
      const full = resolveImage(relative);
      const stat = await fs.stat(full);
      if (!stat.isFile()) { json(res, 404, { error: "Not found" }); return; }
      const type = ({ ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" })[path.extname(full).toLowerCase()];
      res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      const stream = createReadStream(full);
      stream.on("error", () => { if (!res.headersSent) json(res, 404, { error: "Not found" }); else res.destroy(); });
      stream.pipe(res);
      return;
    }
    json(res, 404, { error: "Not found" });
  } catch (error) {
    json(res, error.statusCode || 400, { error: error instanceof Error ? error.message : "Request failed." });
  }
});
server.listen(PORT, HOST, () => {
  console.log("Photo Manager: http://" + HOST + ":" + PORT);
  console.log("Stop with Ctrl+C.");
});
