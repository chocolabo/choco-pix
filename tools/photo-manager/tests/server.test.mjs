import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const PORT = 4400 + Math.floor(Math.random() * 500);
const BASE = "http://127.0.0.1:" + PORT;

test("Photo Manager serves local UI, photos and image files and saves tags without losing metadata", async (t) => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "choco-pix-manager-"));
  const images = path.join(temp, "src", "images", "set");
  const otherImages = path.join(temp, "src", "images", "other");
  const dataDir = path.join(temp, "src", "data");
  const uiDir = path.join(temp, "tools", "photo-manager");
  const publicDir = path.join(temp, "public");
  const photoSwipeDist = path.join(temp, "node_modules", "photoswipe", "dist");
  await fs.mkdir(images, { recursive: true });
  await fs.mkdir(otherImages, { recursive: true });
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(uiDir, { recursive: true });
  await fs.mkdir(publicDir, { recursive: true });
  await fs.copyFile(path.join(ROOT, "public", "favicon.svg"), path.join(publicDir, "favicon.svg"));
  await fs.mkdir(photoSwipeDist, { recursive: true });
  await fs.writeFile(path.join(photoSwipeDist, "photoswipe.css"), "/* PhotoSwipe test CSS */");
  await fs.writeFile(path.join(photoSwipeDist, "photoswipe-lightbox.esm.js"), "export default class PhotoSwipeLightbox {}");
  await fs.writeFile(path.join(photoSwipeDist, "photoswipe.esm.js"), "export default class PhotoSwipe {}");
  const imageBytes = Buffer.from("fake image bytes");
  await fs.writeFile(path.join(images, "photo.webp"), imageBytes);
  await fs.writeFile(path.join(otherImages, "photo-2.webp"), Buffer.from("second image bytes"));
  await fs.writeFile(path.join(dataDir, "photos.generated.json"), JSON.stringify([
    { path: "set/photo.webp", fileName: "photo.webp", folderPath: "set", alt: "test", title: "", description: "", tags: ["old"] },
    { path: "other/photo-2.webp", fileName: "photo-2.webp", folderPath: "other", alt: "second", title: "", description: "", tags: ["bulk"] },
  ]));
  await fs.copyFile(path.join(ROOT, "tools", "photo-manager", "index.html"), path.join(uiDir, "index.html"));
  await fs.writeFile(path.join(images, "photos.meta.json"), JSON.stringify({
    "photo.webp": { alt: "更新したalt", title: "title", description: "desc", tags: ["old"], camera: "camera", custom: { keep: true } },
  }, null, 2));
  await fs.writeFile(path.join(otherImages, "photos.meta.json"), JSON.stringify({
    "photo-2.webp": { alt: "2枚目のalt", title: "second title", description: "second description", tags: ["bulk"], camera: "camera 2" },
  }, null, 2));
  const testServer = path.join(temp, "server.mjs");
  const serverSource = await fs.readFile(path.join(ROOT, "tools", "photo-manager", "server.mjs"), "utf8");
  await fs.writeFile(testServer, serverSource.replace('const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");', `const ROOT = ${JSON.stringify(temp)};`));
  const child = spawn(process.execPath, [testServer], { env: { ...process.env, PHOTO_MANAGER_PORT: String(PORT) }, stdio: "ignore" });
  t.after(async () => { child.kill(); await fs.rm(temp, { recursive: true, force: true }); });
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try { const response = await fetch(BASE); if (response.ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "server should start");
  const page = await fetch(BASE);
  const pageHtml = await page.text();
  assert.ok(pageHtml.includes("Photo Manager | Choco Pix"), "manager HTML should be served");
  assert.ok(pageHtml.includes('<link rel="icon" type="image/svg+xml" href="/favicon.svg">'), "manager should use the public-site favicon");
  assert.ok(pageHtml.includes('<img class="brand-icon" src="/favicon.svg" alt="" width="38" height="38">'), "manager header should reuse the public-site favicon");
  assert.ok(!pageHtml.includes('<div class="mark">CP</div>'), "old text brand mark should be removed");
  assert.ok(pageHtml.includes('id="themeToggle"'), "theme toggle should be available");
  assert.ok(pageHtml.includes('class="theme-icon theme-icon--moon"'), "theme toggle should use the Lucide moon icon");
  assert.ok(pageHtml.includes('class="theme-icon theme-icon--sun"'), "theme toggle should use the Lucide sun icon");
  assert.ok(!pageHtml.includes('id="themeLabel"'), "theme toggle should not show a text label");
  assert.ok(pageHtml.includes("--page-bg:#f7f6f3;--surface:#fff;--text:#282725;--text-muted:#77736d;--border:#e6e2dc"), "light theme should match the public-site palette");
  assert.ok(pageHtml.includes("--page-bg:#171716;--surface:#222220;--text:#f1efeb;--text-muted:#aaa69e;--border:#393733"), "dark theme should match the public-site palette");
  assert.ok(pageHtml.includes('localStorage.setItem("choco-pix-photo-manager-theme",next)'), "theme choice should persist locally");
  assert.ok(pageHtml.includes('window.matchMedia?.("(prefers-color-scheme: dark)")'), "initial theme should follow the system preference");
  assert.match(pageHtml, /PhotoSwipeLightbox/);
  assert.ok(pageHtml.includes('id="photoAlt"') && pageHtml.includes('id="photoTitle"') && pageHtml.includes('id="photoDescription"'), "photo metadata fields should be available");
  assert.ok(pageHtml.includes('role="tablist"') && pageHtml.includes('id="tagsTab"') && pageHtml.includes('id="metadataTab"'), "tag and photo metadata tabs should be available");
  assert.ok(pageHtml.includes('id="tagsPanel"') && pageHtml.includes('id="metadataPanel"'), "tab panels should be available");
  assert.ok(pageHtml.includes('id="save"') && pageHtml.includes('class="actions"'), "save action should remain outside the scrollable tab content");
  assert.ok(pageHtml.includes('...metadata'), "metadata fields should be included in the save request");
  assert.ok(pageHtml.includes('function markDirty()'), "metadata edits should participate in dirty tracking");
  assert.ok(pageHtml.includes('id="bulkToolbar"'), "bulk tag toolbar should be present");
  assert.ok(pageHtml.includes('id="bulkAdd"'), "bulk tag action should be present");
  assert.ok(pageHtml.includes('id="bulkModeAdd"'), "bulk add mode should be available");
  assert.ok(pageHtml.includes('id="bulkModeRemove"'), "bulk remove mode should be available");
  assert.ok(pageHtml.includes('/api/tags/bulk/remove'), "bulk remove UI should call the removal endpoint");
  assert.ok(pageHtml.includes("選択した") && pageHtml.includes("削除しますか？"), "bulk removal should require confirmation");
  assert.ok(pageHtml.includes("photo-select"), "photo cards should expose multi-select checkboxes");
  assert.ok(pageHtml.includes('id="multiSelection"'), "tag editor should have a multi-photo selection view");
  assert.ok(pageHtml.includes('id="multiSelectionList"'), "multi-photo view should list selected photos");
  assert.ok(pageHtml.includes("function updateTagEditorSelection()"), "tag editor should switch views based on multi-selection");
  assert.ok(pageHtml.includes("個別編集に未保存の変更があります"), "multi-selection should not hide unsaved individual edits");
  assert.ok(pageHtml.includes("チェックで複数選択"), "gallery should explain how to select multiple photos");
  assert.ok(pageHtml.includes("function parseTagInput(value)"), "tag inputs should support multiple tags");
  assert.ok(pageHtml.includes("function renderTags()"), "selected photo tags should be rendered in the tag editor");
  assert.ok(pageHtml.includes("カンマ・改行区切り"), "tag inputs should explain accepted separators");
  assert.ok(pageHtml.includes("photoSwipe.loadAndOpen(0,[{"), "PhotoSwipe must receive the slide array as its second argument");
  for (const [asset, expectedType] of [
    ["/vendor/photoswipe.css", "text/css"],
    ["/vendor/photoswipe-lightbox.esm.js", "text/javascript"],
    ["/vendor/photoswipe.esm.js", "text/javascript"],
  ]) {
    const assetResponse = await fetch(BASE + asset);
    assert.equal(assetResponse.status, 200);
    assert.match(assetResponse.headers.get("content-type"), new RegExp(expectedType));
    assert.ok((await assetResponse.text()).length > 0);
  }
  const faviconResponse = await fetch(BASE + "/favicon.svg");
  assert.equal(faviconResponse.status, 200);
  assert.match(faviconResponse.headers.get("content-type"), /image\/svg\+xml/);
  assert.equal(await faviconResponse.text(), await fs.readFile(path.join(publicDir, "favicon.svg"), "utf8"));

  const listResponse = await fetch(BASE + "/api/photos");
  const list = await listResponse.json();
  assert.equal(list.photos.length, 2);
  assert.equal(list.photos[0].thumbnailUrl, "/image/set/photo.webp");
  const imageResponse = await fetch(BASE + "/image/set/photo.webp");
  assert.equal(Buffer.from(await imageResponse.arrayBuffer()).toString(), "fake image bytes");

  const saveResponse = await fetch(BASE + "/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ path: "set/photo.webp", tags: ["new", "new", "  second  "], alt: "更新したalt", title: "更新タイトル", description: "更新した説明文" }),
  });
  assert.equal(saveResponse.status, 200);
  const savedResponse = await saveResponse.json();
  assert.deepEqual(savedResponse.tags, ["new", "second"]);
  const saved = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.equal(saved["photo.webp"].alt, "更新したalt");
  assert.equal(saved["photo.webp"].title, "更新タイトル");
  assert.equal(saved["photo.webp"].description, "更新した説明文");
  assert.equal(saved["photo.webp"].camera, "camera");
  assert.deepEqual(saved["photo.webp"].custom, { keep: true });
  assert.deepEqual(saved["photo.webp"].tags, ["new", "second"]);

  const invalidMetadataResponse = await fetch(BASE + "/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ path: "set/photo.webp", tags: ["new"], alt: "x".repeat(501) }),
  });
  assert.equal(invalidMetadataResponse.status, 400);
  const bulkResponse = await fetch(BASE + "/api/tags/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "other/photo-2.webp"], tags: ["bulk, travel", "landscape\nsunset", "travel"] }),
  });
  assert.equal(bulkResponse.status, 200);
  const bulkResult = await bulkResponse.json();
  assert.equal(bulkResult.updatedCount, 2);
  assert.equal(bulkResult.unchangedCount, 0);
  assert.deepEqual(bulkResult.tags, ["bulk", "travel", "landscape", "sunset"]);
  assert.deepEqual(bulkResult.updated[0], { path: "set/photo.webp", tags: ["new", "second", "bulk", "travel", "landscape", "sunset"], addedTags: ["bulk", "travel", "landscape", "sunset"] });
  assert.deepEqual(bulkResult.updated[1], { path: "other/photo-2.webp", tags: ["bulk", "travel", "landscape", "sunset"], addedTags: ["travel", "landscape", "sunset"] });
  const updatedMeta = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.equal(updatedMeta["photo.webp"].alt, "更新したalt");
  assert.equal(updatedMeta["photo.webp"].camera, "camera");
  assert.deepEqual(updatedMeta["photo.webp"].custom, { keep: true });
  assert.deepEqual(updatedMeta["photo.webp"].tags, ["new", "second", "bulk", "travel", "landscape", "sunset"]);
  const unchangedMeta = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  assert.equal(unchangedMeta["photo-2.webp"].alt, "2枚目のalt");
  assert.deepEqual(unchangedMeta["photo-2.webp"].tags, ["bulk", "travel", "landscape", "sunset"]);

  const repeatedBulkResponse = await fetch(BASE + "/api/tags/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "other/photo-2.webp"], tags: ["bulk", "travel", "landscape", "sunset"] }),
  });
  assert.equal(repeatedBulkResponse.status, 200);
  const repeatedBulkResult = await repeatedBulkResponse.json();
  assert.equal(repeatedBulkResult.updatedCount, 0);
  assert.equal(repeatedBulkResult.unchangedCount, 2);

  const invalidBulkResponse = await fetch(BASE + "/api/tags/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "../outside.webp"], tag: "unsafe" }),
  });
  assert.equal(invalidBulkResponse.status, 400);
  const afterInvalidBulk = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.deepEqual(afterInvalidBulk["photo.webp"].tags, ["new", "second", "bulk", "travel", "landscape", "sunset"]);

  const crossOriginBulk = await fetch(BASE + "/api/tags/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://example.com" },
    body: JSON.stringify({ paths: ["set/photo.webp"], tag: "bad" }),
  });
  assert.equal(crossOriginBulk.status, 403);

  assert.equal(typeof bulkResult.undoToken, "string");
  const undoResponse = await fetch(BASE + "/api/tags/bulk/undo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ undoToken: bulkResult.undoToken }),
  });
  assert.equal(undoResponse.status, 200);
  const undoResult = await undoResponse.json();
  assert.equal(undoResult.restoredCount, 2);
  assert.deepEqual(undoResult.restored, [
    { path: "set/photo.webp", tags: ["new", "second"] },
    { path: "other/photo-2.webp", tags: ["bulk"] },
  ]);
  const restoredMeta = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.deepEqual(restoredMeta["photo.webp"].tags, ["new", "second"]);
  assert.equal(restoredMeta["photo.webp"].alt, "更新したalt");
  assert.equal(restoredMeta["photo.webp"].camera, "camera");
  assert.deepEqual(restoredMeta["photo.webp"].custom, { keep: true });
  const untouchedMeta = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  assert.deepEqual(untouchedMeta["photo-2.webp"].tags, ["bulk"]);

  const repeatedUndoResponse = await fetch(BASE + "/api/tags/bulk/undo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ undoToken: bulkResult.undoToken }),
  });
  assert.equal(repeatedUndoResponse.status, 409);

  const bulkRemoveResponse = await fetch(BASE + "/api/tags/bulk/remove", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "other/photo-2.webp"], tags: ["new, bulk", "not-present"] }),
  });
  assert.equal(bulkRemoveResponse.status, 200);
  const bulkRemoveResult = await bulkRemoveResponse.json();
  assert.equal(bulkRemoveResult.updatedCount, 2);
  assert.equal(bulkRemoveResult.unchangedCount, 0);
  assert.deepEqual(bulkRemoveResult.tags, ["new", "bulk", "not-present"]);
  assert.deepEqual(bulkRemoveResult.updated, [
    { path: "set/photo.webp", tags: ["second"], removedTags: ["new"] },
    { path: "other/photo-2.webp", tags: [], removedTags: ["bulk"] },
  ]);
  const removedFirstMeta = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.deepEqual(removedFirstMeta["photo.webp"].tags, ["second"]);
  assert.equal(removedFirstMeta["photo.webp"].alt, "更新したalt");
  assert.equal(removedFirstMeta["photo.webp"].camera, "camera");
  assert.deepEqual(removedFirstMeta["photo.webp"].custom, { keep: true });
  const removedSecondMeta = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  assert.deepEqual(removedSecondMeta["photo-2.webp"].tags, []);
  assert.equal(removedSecondMeta["photo-2.webp"].alt, "2枚目のalt");

  const noMatchRemoveResponse = await fetch(BASE + "/api/tags/bulk/remove", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "other/photo-2.webp"], tags: ["missing"] }),
  });
  assert.equal(noMatchRemoveResponse.status, 200);
  const noMatchRemoveResult = await noMatchRemoveResponse.json();
  assert.equal(noMatchRemoveResult.updatedCount, 0);
  assert.equal(noMatchRemoveResult.unchangedCount, 2);
  assert.equal(noMatchRemoveResult.undoToken, null);

  const undoRemoveResponse = await fetch(BASE + "/api/tags/bulk/undo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ undoToken: bulkRemoveResult.undoToken }),
  });
  assert.equal(undoRemoveResponse.status, 200);
  const undoRemoveResult = await undoRemoveResponse.json();
  assert.equal(undoRemoveResult.restoredCount, 2);
  assert.deepEqual(undoRemoveResult.restored, [
    { path: "set/photo.webp", tags: ["new", "second"] },
    { path: "other/photo-2.webp", tags: ["bulk"] },
  ]);
  const afterRemoveUndoOne = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  const afterRemoveUndoTwo = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  assert.deepEqual(afterRemoveUndoOne["photo.webp"].tags, ["new", "second"]);
  assert.deepEqual(afterRemoveUndoTwo["photo-2.webp"].tags, ["bulk"]);

  const repeatedRemoveUndo = await fetch(BASE + "/api/tags/bulk/undo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ undoToken: bulkRemoveResult.undoToken }),
  });
  assert.equal(repeatedRemoveUndo.status, 409);

  const invalidRemovePath = await fetch(BASE + "/api/tags/bulk/remove", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "../outside.webp"], tags: ["new"] }),
  });
  assert.equal(invalidRemovePath.status, 400);
  const crossOriginRemove = await fetch(BASE + "/api/tags/bulk/remove", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://example.com" },
    body: JSON.stringify({ paths: ["set/photo.webp"], tags: ["new"] }),
  });
  assert.equal(crossOriginRemove.status, 403);

  const conflictBulkResponse = await fetch(BASE + "/api/tags/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ paths: ["set/photo.webp", "other/photo-2.webp"], tags: ["conflict-check", "nature"] }),
  });
  assert.equal(conflictBulkResponse.status, 200);
  const conflictBulkResult = await conflictBulkResponse.json();
  assert.equal(conflictBulkResult.updatedCount, 2);
  const externallyChangedMeta = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  externallyChangedMeta["photo-2.webp"].camera = "changed after bulk save";
  await fs.writeFile(path.join(otherImages, "photos.meta.json"), JSON.stringify(externallyChangedMeta, null, 2) + "\n");

  const conflictUndoResponse = await fetch(BASE + "/api/tags/bulk/undo", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ undoToken: conflictBulkResult.undoToken }),
  });
  assert.equal(conflictUndoResponse.status, 409);
  const firstNotPartiallyReverted = JSON.parse(await fs.readFile(path.join(images, "photos.meta.json"), "utf8"));
  assert.ok(firstNotPartiallyReverted["photo.webp"].tags.includes("conflict-check"));
  assert.ok(firstNotPartiallyReverted["photo.webp"].tags.includes("nature"));
  const secondExternalChangePreserved = JSON.parse(await fs.readFile(path.join(otherImages, "photos.meta.json"), "utf8"));
  assert.ok(secondExternalChangePreserved["photo-2.webp"].tags.includes("conflict-check"));
  assert.ok(secondExternalChangePreserved["photo-2.webp"].tags.includes("nature"));
  assert.equal(secondExternalChangePreserved["photo-2.webp"].camera, "changed after bulk save");

  const traversal = await fetch(BASE + "/api/tags", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ path: "../outside.webp", tags: ["bad"] }),
  });
  assert.equal(traversal.status, 400);
  const crossOrigin = await fetch(BASE + "/api/tags", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "http://example.com" },
    body: JSON.stringify({ path: "set/photo.webp", tags: ["bad"] }),
  });
  assert.equal(crossOrigin.status, 403);
});
