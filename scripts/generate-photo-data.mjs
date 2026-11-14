import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import exifr from "exifr";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMAGE_ROOT = path.join(PROJECT_ROOT, "src", "images");
const OUTPUT_FILE = path.join(PROJECT_ROOT, "src", "data", "photos.generated.json");
const META_FILE_NAME = "photos.meta.json";
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function toPosixPath(value) { return value.split(path.sep).join("/"); }

function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value).normalize("NFKC").replace(/\s+/g, " ").trim();
}

function toNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.includes("/")) {
      const parts = text.split("/").map(Number);
      if (parts.length === 2 && parts.every(Number.isFinite) && parts[1] !== 0) return parts[0] / parts[1];
    }
    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }
  if (value && typeof value === "object" && "numerator" in value && "denominator" in value) {
    const numerator = Number(value.numerator);
    const denominator = Number(value.denominator);
    if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0) return numerator / denominator;
  }
  return null;
}

function normalizeTakenAt(value) {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  const raw = normalizeText(value);
  const match = raw.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
  if (match) {
    const parts = match.slice(1).map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2], parts[3], parts[4], parts[5]);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function formatAperture(value) {
  if (value === null || value === undefined || value === "") return null;
  const raw = normalizeText(value);
  if (/^f\//i.test(raw)) return raw;
  const number = toNumber(value);
  return number !== null && number > 0 ? "f/" + number : null;
}

function formatShutterSpeed(value) {
  const number = toNumber(value);
  if (number === null || number <= 0) return null;
  if (number >= 1) return number + "s";
  const denominator = Math.round(1 / number);
  return denominator > 0 ? "1/" + denominator + "s" : null;
}

function normalizeMetaEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) entry = {};
  return {
    alt: typeof entry.alt === "string" ? entry.alt : "",
    title: typeof entry.title === "string" ? entry.title : "",
    description: typeof entry.description === "string" ? entry.description : "",
    camera: typeof entry.camera === "string" ? entry.camera.trim() : "",
    lens: typeof entry.lens === "string" ? entry.lens.trim() : "",
    tags: Array.isArray(entry.tags) ? entry.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim()).filter(Boolean) : [],
  };
}

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(fullPath)));
    else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(fullPath);
  }
  return files;
}

async function readFolderMeta(folderPath, fileNames) {
  const metaPath = path.join(folderPath, META_FILE_NAME);
  let meta = {};
  try {
    const parsed = JSON.parse(await fs.readFile(metaPath, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("The root value must be a JSON object.");
    meta = parsed;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") meta = {};
    else throw new Error("Could not read " + metaPath + ": " + (error instanceof Error ? error.message : String(error)));
  }
  let changed = false;
  for (const fileName of fileNames) {
    if (!Object.hasOwn(meta, fileName)) {
      meta[fileName] = { alt: "", title: "", description: "", camera: "", lens: "", tags: [] };
      changed = true;
    }
  }
  if (changed) {
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2) + "\n", "utf8");
    console.log("Updated metadata: " + path.relative(PROJECT_ROOT, metaPath));
  }
  return meta;
}

async function readExif(filePath) {
  try {
    const tags = await exifr.parse(filePath, { gps: false });
    if (!tags) return {};
    const make = normalizeText(tags.Make);
    const model = normalizeText(tags.Model);
    const camera = model && make && !model.toLowerCase().startsWith(make.toLowerCase()) ? make + " " + model : (model || make);
    const iso = toNumber(tags.ISO);
    return {
      camera: camera || null,
      lens: normalizeText(tags.LensModel || tags.Lens) || null,
      aperture: formatAperture(tags.FNumber),
      shutterSpeed: formatShutterSpeed(tags.ExposureTime),
      iso: iso !== null ? iso : null,
      takenAt: normalizeTakenAt(tags.DateTimeOriginal || tags.DateTimeDigitized || tags.CreateDate),
    };
  } catch (error) {
    console.warn("Could not read EXIF: " + path.relative(IMAGE_ROOT, filePath) + " (" + (error instanceof Error ? error.message : String(error)) + ")");
    return {};
  }
}

async function main() {
  await fs.mkdir(IMAGE_ROOT, { recursive: true });
  const imageFiles = (await walk(IMAGE_ROOT)).sort((a, b) => a.localeCompare(b, "ja"));
  const filesByFolder = new Map();
  for (const file of imageFiles) {
    const folder = path.dirname(file);
    if (!filesByFolder.has(folder)) filesByFolder.set(folder, []);
    filesByFolder.get(folder).push(path.basename(file));
  }
  const folderCache = new Map();
  const photos = [];
  for (const fullPath of imageFiles) {
    const relativePath = toPosixPath(path.relative(IMAGE_ROOT, fullPath));
    const fileName = path.basename(fullPath);
    const folderPath = path.dirname(fullPath);
    let folderMeta = folderCache.get(folderPath);
    if (!folderMeta) {
      folderMeta = await readFolderMeta(folderPath, filesByFolder.get(folderPath) || []);
      folderCache.set(folderPath, folderMeta);
    }
    const manual = normalizeMetaEntry(folderMeta[fileName]);
    const exif = await readExif(fullPath);
    photos.push({
      path: relativePath,
      fileName,
      folderPath: path.posix.dirname(relativePath) === "." ? "" : path.posix.dirname(relativePath),
      camera: manual.camera || exif.camera || null,
      lens: manual.lens || exif.lens || null,
      aperture: exif.aperture || null,
      shutterSpeed: exif.shutterSpeed || null,
      iso: exif.iso ?? null,
      takenAt: exif.takenAt || null,
      alt: manual.alt,
      title: manual.title,
      description: manual.description,
      tags: manual.tags,
    });
  }
  photos.sort((a, b) => {
    if (a.takenAt && b.takenAt) return b.takenAt.localeCompare(a.takenAt);
    if (a.takenAt) return -1;
    if (b.takenAt) return 1;
    return b.path.localeCompare(a.path, "ja");
  });
  await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(photos, null, 2) + "\n", "utf8");
  const cameraCount = photos.filter((photo) => photo.camera).length;
  const lensCount = photos.filter((photo) => photo.lens).length;
  const dateCount = photos.filter((photo) => photo.takenAt).length;
  console.log("Generated " + photos.length + " photo record(s): " + path.relative(PROJECT_ROOT, OUTPUT_FILE));
  console.log("Photo metadata summary: camera " + cameraCount + ", lens " + lensCount + ", date " + dateCount + ".");
  if (photos.length > 0 && cameraCount === 0 && lensCount === 0) {
    console.warn("No camera or lens names were read. You can set camera and lens manually in photos.meta.json.");
  }
  console.log("GPS metadata is not collected.");
}

main().catch((error) => {
  console.error("Failed to generate photo data.");
  console.error(error);
  process.exitCode = 1;
});
