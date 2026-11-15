import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import exifr from "exifr";
import sharp from "sharp";
import { settings } from "../src/config/settings.ts";

const DELETE_MISSING_METADATA = settings.gallery.deleteMissingMetadata;

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMAGE_ROOT = path.join(PROJECT_ROOT, "src", "images");
const OUTPUT_FILE = path.join(PROJECT_ROOT, "src", "data", "photos.generated.json");
const META_FILE_NAME = "photos.meta.json";
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const CAMERA_ALIASES_FILE = path.join(PROJECT_ROOT, "src", "data", "camera-aliases.json");
const LENS_ALIASES_FILE = path.join(PROJECT_ROOT, "src", "data", "lens-aliases.json");
const cameraAliases = JSON.parse(await fs.readFile(CAMERA_ALIASES_FILE, "utf8"));
const lensAliases = JSON.parse(await fs.readFile(LENS_ALIASES_FILE, "utf8"));

function toPosixPath(value) {
  return value.split(path.sep).join("/");
}

function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value).normalize("NFKC").replace(/\s+/g, " ").trim();
}

function normalizeCameraName(make, model) {
  const rawMake = normalizeText(make);
  const rawModel = normalizeText(model);
  const aliasKey = [rawMake, rawModel].filter(Boolean).join(" ");
  const displayName =
    rawModel && rawMake && !rawModel.toLowerCase().startsWith(rawMake.toLowerCase())
      ? rawMake + " " + rawModel
      : (rawModel || rawMake);

  return cameraAliases[aliasKey] || cameraAliases[displayName] || displayName;
}

function normalizeLensName(value) {
  const name = normalizeText(value);
  return lensAliases[name] || name;
}

function toNumber(value) {
  if (Array.isArray(value)) return value.length ? toNumber(value[0]) : null;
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
  const directories = [directory];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = await walk(fullPath);
      files.push(...nested.files);
      directories.push(...nested.directories);
    } else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return { files, directories };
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
  const existingFileNames = new Set(fileNames);
  const missingFileNames = Object.keys(meta).filter((fileName) => !existingFileNames.has(fileName));

  if (missingFileNames.length > 0) {
    const relativeMetaPath = path.relative(PROJECT_ROOT, metaPath);
    if (DELETE_MISSING_METADATA) {
      for (const fileName of missingFileNames) delete meta[fileName];
      changed = true;
      console.log("Removed metadata for missing image(s): " + relativeMetaPath + " (" + missingFileNames.join(", ") + ")");
    } else {
      console.warn("Metadata entry references missing image(s): " + relativeMetaPath + " (" + missingFileNames.join(", ") + ")");
    }
  }

  for (const fileName of fileNames) {
    const existingEntry = meta[fileName];
    const entry =
      existingEntry && typeof existingEntry === "object" && !Array.isArray(existingEntry)
        ? existingEntry
        : { camera: "", lens: "" };

    const orderedEntry = {
      alt: Object.hasOwn(entry, "alt") ? entry.alt : "",
      title: Object.hasOwn(entry, "title") ? entry.title : "",
      description: Object.hasOwn(entry, "description") ? entry.description : "",
      tags: Object.hasOwn(entry, "tags") ? entry.tags : [],
    };

    // Keep camera, lens, and any custom metadata after the four standard fields.
    for (const [key, value] of Object.entries(entry)) {
      if (!Object.hasOwn(orderedEntry, key)) orderedEntry[key] = value;
    }

    const previousKeys = Object.keys(existingEntry && typeof existingEntry === "object" && !Array.isArray(existingEntry) ? existingEntry : {});
    const orderedKeys = Object.keys(orderedEntry);
    const entryChanged =
      previousKeys.length !== orderedKeys.length ||
      previousKeys.some((key, index) => key !== orderedKeys[index]) ||
      !existingEntry ||
      typeof existingEntry !== "object" ||
      Array.isArray(existingEntry);

    if (entryChanged) changed = true;
    meta[fileName] = orderedEntry;
  }
  if (changed) {
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2) + "\n", "utf8");
    console.log("Updated metadata: " + path.relative(PROJECT_ROOT, metaPath));
  }
  return meta;
}

function parseWebpTiffExif(exifBuffer) {
  if (!Buffer.isBuffer(exifBuffer) || exifBuffer.length < 8) return null;

  let tiffStart = 0;
  if (exifBuffer.subarray(0, 4).toString("ascii") === "Exif") {
    tiffStart = exifBuffer.subarray(4, 6).every((byte) => byte === 0) ? 6 : 4;
  }
  if (tiffStart + 8 > exifBuffer.length) return null;

  const byteOrder = exifBuffer.toString("ascii", tiffStart, tiffStart + 2);
  if (byteOrder !== "II" && byteOrder !== "MM") return null;
  const littleEndian = byteOrder === "II";

  const hasRange = (offset, length) => Number.isInteger(offset) && offset >= tiffStart && length >= 0 && offset + length <= exifBuffer.length;
  const readUInt16 = (offset) => littleEndian ? exifBuffer.readUInt16LE(offset) : exifBuffer.readUInt16BE(offset);
  const readUInt32 = (offset) => littleEndian ? exifBuffer.readUInt32LE(offset) : exifBuffer.readUInt32BE(offset);
  const readInt32 = (offset) => littleEndian ? exifBuffer.readInt32LE(offset) : exifBuffer.readInt32BE(offset);

  if (!hasRange(tiffStart, 8) || readUInt16(tiffStart + 2) !== 42) return null;

  const typeSizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

  function readEntryValue(entryOffset, type, count) {
    const unitSize = typeSizes[type];
    if (!unitSize || !Number.isInteger(count) || count < 1 || count > 100000) return null;
    const byteLength = unitSize * count;
    const valueOffset = byteLength <= 4 ? entryOffset + 8 : tiffStart + readUInt32(entryOffset + 8);
    if (!hasRange(valueOffset, byteLength)) return null;

    const values = [];
    for (let index = 0; index < count; index += 1) {
      const offset = valueOffset + index * unitSize;
      if (type === 2) {
        const end = valueOffset + byteLength;
        values.push(exifBuffer.subarray(offset, end).toString("utf8").replace(/\0+$/, "").trim());
        break;
      }
      if (type === 1 || type === 6 || type === 7) values.push(exifBuffer.readUInt8(offset));
      else if (type === 3) values.push(readUInt16(offset));
      else if (type === 4 || type === 11) values.push(readUInt32(offset));
      else if (type === 5) {
        const numerator = readUInt32(offset);
        const denominator = readUInt32(offset + 4);
        values.push(denominator === 0 ? null : numerator / denominator);
      } else if (type === 8) values.push(littleEndian ? exifBuffer.readInt16LE(offset) : exifBuffer.readInt16BE(offset));
      else if (type === 9) values.push(readInt32(offset));
      else if (type === 10) {
        const numerator = readInt32(offset);
        const denominator = readInt32(offset + 4);
        values.push(denominator === 0 ? null : numerator / denominator);
      } else if (type === 12) {
        const view = littleEndian ? exifBuffer.readDoubleLE(offset) : exifBuffer.readDoubleBE(offset);
        values.push(view);
      }
    }
    return values.length === 1 ? values[0] : values;
  }

  function readIfd(relativeOffset) {
    if (!Number.isInteger(relativeOffset) || relativeOffset <= 0) return new Map();
    const ifdOffset = tiffStart + relativeOffset;
    if (!hasRange(ifdOffset, 2)) return new Map();
    const entryCount = readUInt16(ifdOffset);
    if (entryCount > 4096 || !hasRange(ifdOffset + 2, entryCount * 12)) return new Map();

    const entries = new Map();
    for (let index = 0; index < entryCount; index += 1) {
      const entryOffset = ifdOffset + 2 + index * 12;
      const tag = readUInt16(entryOffset);
      const type = readUInt16(entryOffset + 2);
      const count = readUInt32(entryOffset + 4);
      const value = readEntryValue(entryOffset, type, count);
      if (value !== null) entries.set(tag, value);
    }
    return entries;
  }

  const ifd0Offset = readUInt32(tiffStart + 4);
  const ifd0 = readIfd(ifd0Offset);
  const exifIfdPointer = toNumber(ifd0.get(0x8769));
  const exifIfd = exifIfdPointer ? readIfd(exifIfdPointer) : new Map();

  return {
    cameraMake: ifd0.get(0x010f) ?? null,
    cameraModel: ifd0.get(0x0110) ?? null,
    dateTime: ifd0.get(0x0132) ?? null,
    dateTimeOriginal: exifIfd.get(0x9003) ?? null,
    dateTimeDigitized: exifIfd.get(0x9004) ?? null,
    exposureTime: exifIfd.get(0x829a) ?? null,
    fNumber: exifIfd.get(0x829d) ?? null,
    iso: exifIfd.get(0x8827) ?? exifIfd.get(0x8833) ?? null,
    // Some WebP files store LensMake / LensModel in IFD0 instead of ExifIFD.
    lensMake: ifd0.get(0xa433) ?? exifIfd.get(0xa433) ?? null,
    lensModel: ifd0.get(0xa434) ?? exifIfd.get(0xa434) ?? null,
  };
}

async function readWebpExif(filePath) {
  const metadata = await sharp(filePath).metadata();
  if (!metadata.exif) return {};

  const tags = parseWebpTiffExif(metadata.exif);
  if (!tags) {
    console.warn("Could not parse WebP EXIF chunk: " + path.relative(IMAGE_ROOT, filePath));
    return {};
  }

  const camera = normalizeCameraName(tags.cameraMake, tags.cameraModel);
  const lens = normalizeLensName(tags.lensModel || tags.lensMake);

  return {
    camera: camera || null,
    lens: lens || null,
    aperture: formatAperture(tags.fNumber),
    shutterSpeed: formatShutterSpeed(tags.exposureTime),
    iso: toNumber(tags.iso),
    takenAt: normalizeTakenAt(tags.dateTimeOriginal || tags.dateTimeDigitized || tags.dateTime),
  };
}

async function readExif(filePath) {
  try {
    if (path.extname(filePath).toLowerCase() === ".webp") {
      return await readWebpExif(filePath);
    }

    const tags = await exifr.parse(filePath, { gps: false });
    if (!tags) return {};
    const camera = normalizeCameraName(tags.Make, tags.Model);
    const lens = normalizeLensName(tags.LensModel || tags.Lens);
    const iso = toNumber(tags.ISO ?? tags.ISOSpeedRatings);
    return {
      camera: camera || null,
      lens: lens || null,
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
  const walked = await walk(IMAGE_ROOT);
  const imageFiles = walked.files.sort((a, b) => a.localeCompare(b, "ja"));
  const filesByFolder = new Map();
  for (const file of imageFiles) {
    const folder = path.dirname(file);
    if (!filesByFolder.has(folder)) filesByFolder.set(folder, []);
    filesByFolder.get(folder).push(path.basename(file));
  }

  const folderCache = new Map();
  for (const folderPath of walked.directories) {
    folderCache.set(folderPath, await readFolderMeta(folderPath, filesByFolder.get(folderPath) || []));
  }

  const photos = [];
  for (const fullPath of imageFiles) {
    const relativePath = toPosixPath(path.relative(IMAGE_ROOT, fullPath));
    const fileName = path.basename(fullPath);
    const folderPath = path.dirname(fullPath);
    const folderMeta = folderCache.get(folderPath) || {};

    const manual = normalizeMetaEntry(folderMeta[fileName]);
    const exif = await readExif(fullPath);
    photos.push({
      path: relativePath,
      fileName,
      folderPath: path.posix.dirname(relativePath) === "." ? "" : path.posix.dirname(relativePath),
      camera: normalizeCameraName("", manual.camera) || exif.camera || null,
      lens: normalizeLensName(manual.lens) || exif.lens || null,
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

// Keep the standard order from the folder/file-name-sorted image list.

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
