import assert from "node:assert/strict";
import test from "node:test";
import { issueWindow } from "./week";

test("Saturday morning drafts the week that just finished", () => {
  const window = issueWindow(new Date("2026-12-05T06:30:00+01:00"));
  assert.equal(window.publishOn, "2026-12-05");
  assert.equal(window.weekStart, "2026-11-28");
  assert.equal(window.weekEnd, "2026-12-04");
  assert.match(window.startPublishedDate, /^2026-11-28T00:00:00\+01:00$/);
  assert.match(window.endPublishedDate, /^2026-12-04T23:59:59\+01:00$/);
});

test("a Sunday run still targets the Saturday issue", () => {
  const window = issueWindow(new Date("2026-12-06T18:00:00+01:00"));
  assert.equal(window.publishOn, "2026-12-05");
  assert.equal(window.weekStart, "2026-11-28");
  assert.equal(window.weekEnd, "2026-12-04");
});
