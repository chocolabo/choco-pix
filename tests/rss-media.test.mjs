import assert from "node:assert/strict";
import test from "node:test";
import { createMediaContent, MEDIA_RSS_NAMESPACE } from "../src/lib/rss-media.ts";

test("uses the Media RSS namespace URI", () => {
  assert.equal(MEDIA_RSS_NAMESPACE, "http://search.yahoo.com/mrss/");
});

test("creates Media RSS image metadata for a photo URL", () => {
  assert.equal(
    createMediaContent("https://example.com/photos/photo.webp"),
    '<media:content url="https://example.com/photos/photo.webp" medium="image" />',
  );
});

test("escapes special characters in the Media RSS URL attribute", () => {
  assert.equal(
    createMediaContent("https://example.com/photo.webp?size=large&format=webp"),
    '<media:content url="https://example.com/photo.webp?size=large&amp;format=webp" medium="image" />',
  );
});

test("omits Media RSS metadata when no image URL is available", () => {
  assert.equal(createMediaContent(null), undefined);
  assert.equal(createMediaContent("   "), undefined);
});
