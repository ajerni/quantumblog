import assert from "node:assert/strict";
import test from "node:test";
import { canonicalUrl, sourceName } from "./urls";

test("canonicalUrl drops tracking and a trailing slash", () => {
  assert.equal(
    canonicalUrl("https://www.Example.com/story/?utm_source=newsletter&id=3"),
    "https://example.com/story?id=3",
  );
});

test("sourceName is the hostname", () => {
  assert.equal(sourceName("https://quantumai.google/blog/chip"), "quantumai.google");
});
