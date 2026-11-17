function normalizeTimeZoneOffset(value) {
  if (value === null || value === undefined || value === "") return null;
  const raw = String(value).trim();
  if (/^z$/i.test(raw)) return "Z";

  const match = /^([+-])(\\d{2}):?(\\d{2})$/.exec(raw);
  if (!match) return null;

  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return null;

  return match[1] + match[2] + ":" + match[3];
}

function isValidDateTime(year, month, day, hour, minute, second) {
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function dateObjectToExifString(value) {
  if (Number.isNaN(value.getTime())) return null;
  const pad = (part) => String(part).padStart(2, "0");
  return [
    String(value.getFullYear()).padStart(4, "0"),
    pad(value.getMonth() + 1),
    pad(value.getDate()),
  ].join(":") + " " + [
    pad(value.getHours()),
    pad(value.getMinutes()),
    pad(value.getSeconds()),
  ].join(":");
}

/**
 * Normalizes an EXIF capture date without assuming the build machine's timezone.
 * EXIF DateTimeOriginal is a camera-local wall-clock value unless an offset is
 * explicitly available in OffsetTimeOriginal.
 */
export function normalizeTakenAt(value, offset = null) {
  if (value === null || value === undefined || value === "") return null;

  const raw = value instanceof Date ? dateObjectToExifString(value) : String(value).trim();
  if (!raw) return null;

  const dateOnly = /^(\\d{4})[:-](\\d{2})[:-](\\d{2})$/.exec(raw);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (!isValidDateTime(year, month, day, 0, 0, 0)) return null;
    return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`;
  }

  const match = /^(\\d{4})[:-](\\d{2})[:-](\\d{2})[ T](\\d{2}):(\\d{2}):(\\d{2})(?:\\.(\\d+))?(?:\\s*(Z|[+-]\\d{2}:?\\d{2}))?$/i.exec(raw);
  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction, inlineOffset] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);

  if (!isValidDateTime(year, month, day, hour, minute, second)) return null;

  const timeZone = normalizeTimeZoneOffset(inlineOffset || offset);
  const timestamp = `${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:${secondText}${fraction ? "." + fraction : ""}`;
  return timestamp + (timeZone ?? "");
}
