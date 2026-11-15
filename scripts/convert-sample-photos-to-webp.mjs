import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import * as exifr from "exifr";

const ROOT = process.cwd();
const SAMPLE_DIRECTORY = path.join(ROOT, "src", "images", "samples");
const METADATA_PATH = path.join(SAMPLE_DIRECTORY, "photos.meta.json");
const SOURCE_EXTENSIONS = new Set([".jpg", ".jpeg"]);
const WEBP_OPTIONS = { quality: 86, effort: 6 };

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function toExifDateTime(value) {
  value = firstValue(value);
  if (!value) return null;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const pad = (number) => String(number).padStart(2, "0");
    return `${value.getFullYear()}:${pad(value.getMonth() + 1)}:${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
  }

  if (typeof value === "string") {
    const normalized = value.trim().replaceAll("-", ":").replaceAll("/", ":");
    const match = /^(\d{4}:\d{2}:\d{2}\s+\d{2}:\d{2}:\d{2})/.exec(normalized);
    if (match) return match[1];
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return toExifDateTime(parsed);
  }

  return null;
}

function toExifRational(value) {
  value = firstValue(value);
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string" && /^\d+\s*\/\s*\d+$/.test(value)) {
    return value.replaceAll(" ", "");
  }

  if (value && typeof value === "object" && "numerator" in value && "denominator" in value) {
    const numerator = Number(value.numerator);
    const denominator = Number(value.denominator);
    if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0) {
      return `${numerator}/${denominator}`;
    }
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;

  const denominator = 100000;
  let numerator = Math.round(numeric * denominator);
  let divisor = denominator;
  let a = numerator;
  let b = divisor;
  while (b !== 0) [a, b] = [b, a % b];
  numerator /= a;
  divisor /= a;
  return `${numerator}/${divisor}`;
}

function toExifInteger(value) {
  value = firstValue(value);
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? String(Math.round(numeric)) : null;
}

function buildSafeExif(tags = {}) {
  const ifd0 = { Orientation: "1" };
  const exifIfd = {};

  const make = firstValue(tags.Make);
  const model = firstValue(tags.Model);
  if (make) ifd0.Make = String(make).trim();
  if (model) ifd0.Model = String(model).trim();

  const dateTime = toExifDateTime(tags.ModifyDate ?? tags.DateTime);
  const dateTimeOriginal = toExifDateTime(tags.DateTimeOriginal);
  const dateTimeDigitized = toExifDateTime(tags.DateTimeDigitized ?? tags.CreateDate);
  if (dateTime) ifd0.DateTime = dateTime;
  if (dateTimeOriginal) exifIfd.DateTimeOriginal = dateTimeOriginal;
  if (dateTimeDigitized) exifIfd.DateTimeDigitized = dateTimeDigitized;

  const lensMake = firstValue(tags.LensMake);
  const lensModel = firstValue(tags.LensModel ?? tags.Lens);
  if (lensMake) exifIfd.LensMake = String(lensMake).trim();
  if (lensModel) exifIfd.LensModel = String(lensModel).trim();

  const exposureTime = toExifRational(tags.ExposureTime);
  const fNumber = toExifRational(tags.FNumber);
  const iso = toExifInteger(tags.ISO ?? tags.ISOSpeedRatings);
  if (exposureTime) exifIfd.ExposureTime = exposureTime;
  if (fNumber) exifIfd.FNumber = fNumber;
  if (iso) exifIfd.ISOSpeedRatings = iso;

  const output = { IFD0: ifd0 };
  if (Object.keys(exifIfd).length > 0) output.IFD2 = exifIfd;
  return output;
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const entries = await fs.readdir(SAMPLE_DIRECTORY, { withFileTypes: true });
  const jpegFiles = entries
    .filter((entry) => entry.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "ja"));

  if (jpegFiles.length === 0) {
    console.log("No JPEG sample photos found. Nothing to convert.");
    return;
  }

  let sourceBytes = 0;
  for (const fileName of jpegFiles) {
    sourceBytes += (await fs.stat(path.join(SAMPLE_DIRECTORY, fileName))).size;
  }

  let metadata;
  try {
    metadata = JSON.parse(await fs.readFile(METADATA_PATH, "utf8"));
  } catch (error) {
    throw new Error("Could not read src/images/samples/photos.meta.json.", { cause: error });
  }

  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new Error("photos.meta.json must contain a JSON object.");
  }

  const plans = [];
  for (const sourceName of jpegFiles) {
    const parsed = path.parse(sourceName);
    const targetName = parsed.name + ".webp";
    const sourcePath = path.join(SAMPLE_DIRECTORY, sourceName);
    const targetPath = path.join(SAMPLE_DIRECTORY, targetName);
    const tempPath = targetPath + ".tmp";
    const targetExists = await fileExists(targetPath);
    const hasSourceMetadata = Object.hasOwn(metadata, sourceName);
    const hasTargetMetadata = Object.hasOwn(metadata, targetName);

    if (hasSourceMetadata && hasTargetMetadata) {
      throw new Error(`Both JPEG and WebP metadata entries already exist for ${parsed.name}.`);
    }
    if (targetExists && !hasTargetMetadata && hasSourceMetadata) {
      // A leftover output from an interrupted earlier run can be safely regenerated.
      plans.push({ sourceName, targetName, sourcePath, targetPath, tempPath, metadataEntry: metadata[sourceName], convert: true });
      continue;
    }
    if (targetExists && hasTargetMetadata && !hasSourceMetadata) {
      // Metadata was updated before an interrupted cleanup. Only remove the old JPEG.
      plans.push({ sourceName, targetName, sourcePath, targetPath, tempPath, metadataEntry: metadata[targetName], convert: false });
      continue;
    }
    if (targetExists) {
      throw new Error(`A WebP destination already exists: ${targetName}`);
    }
    if (!hasSourceMetadata) {
      throw new Error(`No metadata entry found for ${sourceName}. Add it to photos.meta.json before converting.`);
    }

    plans.push({ sourceName, targetName, sourcePath, targetPath, tempPath, metadataEntry: metadata[sourceName], convert: true });
  }

  const createdTemps = [];
  try {
    for (const plan of plans.filter((item) => item.convert)) {
      const tags = await exifr.parse(plan.sourcePath, { gps: false });
      const safeExif = buildSafeExif(tags ?? {});
      let pipeline = sharp(plan.sourcePath).rotate().webp(WEBP_OPTIONS);
      if (Object.keys(safeExif.IFD0).length > 1 || safeExif.IFD2) {
        pipeline = pipeline.withExif(safeExif);
      }
      await pipeline.toFile(plan.tempPath);
      createdTemps.push(plan.tempPath);

      const outputMeta = await sharp(plan.tempPath).metadata();
      if (outputMeta.format !== "webp") {
        throw new Error(`WebP conversion could not be verified: ${plan.targetName}`);
      }
    }
  } catch (error) {
    await Promise.all(createdTemps.map((filePath) => fs.rm(filePath, { force: true })));
    throw error;
  }

  for (const plan of plans.filter((item) => item.convert)) {
    await fs.rename(plan.tempPath, plan.targetPath);
  }

  const nextMetadata = {};
  const replacements = new Map(plans.map((plan) => [plan.sourceName, plan.targetName]));
  for (const [fileName, value] of Object.entries(metadata)) {
    const nextName = replacements.get(fileName) ?? fileName;
    if (Object.hasOwn(nextMetadata, nextName)) {
      throw new Error(`Duplicate metadata filename after conversion: ${nextName}`);
    }
    nextMetadata[nextName] = value;
  }

  const tempMetadataPath = METADATA_PATH + ".tmp";
  await fs.writeFile(tempMetadataPath, JSON.stringify(nextMetadata, null, 2) + "\n", "utf8");
  await fs.rename(tempMetadataPath, METADATA_PATH);

  for (const plan of plans) {
    await fs.rm(plan.sourcePath, { force: true });
  }

  let webpBytes = 0;
  for (const plan of plans) {
    const stat = await fs.stat(plan.targetPath);
    webpBytes += stat.size;
  }

  const reduction = sourceBytes > 0
    ? ((sourceBytes - webpBytes) / sourceBytes) * 100
    : 0;
  console.log(`Converted ${plans.filter((plan) => plan.convert).length} JPEG sample photo(s) to WebP.`);
  console.log(`Updated metadata: ${path.relative(ROOT, METADATA_PATH)}`);
  console.log("GPS EXIF fields are not copied; camera, lens, date and exposure fields are retained when present.");
  console.log(`Source: ${(sourceBytes / 1024 / 1024).toFixed(1)} MiB → WebP: ${(webpBytes / 1024 / 1024).toFixed(1)} MiB (${reduction.toFixed(1)}% smaller).`);
}

main().catch((error) => {
  console.error("Failed to convert sample photos.");
  console.error(error);
  process.exitCode = 1;
});
