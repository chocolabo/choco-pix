import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { normalizeTakenAt } from "../scripts/metadata-date.mjs";

test("keeps EXIF local date and time without assigning a timezone", () => {
  assert.equal(normalizeTakenAt("2024:01:02 03:04:05"), "2024-01-02T03:04:05");
});

test("preserves an explicit EXIF UTC offset", () => {
  assert.equal(normalizeTakenAt("2024:01:02 03:04:05", "+0900"), "2024-01-02T03:04:05+09:00");
});

test("keeps an explicit ISO timezone", () => {
  assert.equal(normalizeTakenAt("2024-01-02T03:04:05.123Z"), "2024-01-02T03:04:05.123Z");
});

test("rejects invalid and unsupported date values", () => {
  assert.equal(normalizeTakenAt("2024:02:30 03:04:05"), null);
  assert.equal(normalizeTakenAt("not a date"), null);
});

test("produces the same result regardless of the process timezone", () => {
  const moduleUrl = new URL("../scripts/metadata-date.mjs", import.meta.url).href;
  const source = `
    import { normalizeTakenAt } from ${JSON.stringify(moduleUrl)};
    console.log(normalizeTakenAt(new Date(2024, 0, 2, 3, 4, 5)));
  `;
  const results = ["UTC", "Asia/Tokyo", "America/Los_Angeles"].map((timezone) => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", source], {
      encoding: "utf8",
      env: { ...process.env, TZ: timezone },
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  });
  assert.deepEqual(new Set(results), new Set(["2024-01-02T03:04:05"]));
});
