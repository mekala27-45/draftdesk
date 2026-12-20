import test from "node:test";
import assert from "node:assert/strict";
import { processThread, SAMPLE_OTHER_THREAD, SAMPLE_THREAD } from "../src/desk.ts";

test("draft uses thread facts and recipient", () => {
  const result = processThread(SAMPLE_THREAD, {}, [SAMPLE_OTHER_THREAD]);
  assert.equal(result.draft.to[0].name, "Maya Chen");
  assert.match(result.draft.body, /Hi Maya/);
  assert.match(result.draft.body, /\$4,800|renewal summary/);
  assert.equal(result.safety.passed, true);
});

test("tone controls change greeting and closing", () => {
  const formal = processThread(SAMPLE_THREAD, { tone: "formal" }).draft.body;
  const concise = processThread(SAMPLE_THREAD, { tone: "concise" }).draft.body;
  assert.match(formal, /Dear Maya/);
  assert.match(formal, /Regards/);
  assert.match(concise, /Thanks/);
});

test("approval decision only appears when selected", () => {
  const text = SAMPLE_THREAD.replace("please send the renewal summary", "please approve the renewal summary");
  assert.doesNotMatch(processThread(text).draft.body, /Approved to proceed/);
  assert.match(processThread(text, { decision: "approve" }).draft.body, /Approved to proceed/);
});

test("summary carries citations and redacts contacts", () => {
  const result = processThread(SAMPLE_THREAD.replace("Maya Chen <maya@example.com>\nDate", "Maya Chen <maya@example.com>\nDate") + " Contact maya@example.com or 555-123-4567.");
  assert.ok(result.summary.points.length > 0);
  assert.ok(result.summary.points.every((point) => point.citation.line > 0));
  assert.doesNotMatch(result.summary.points.map((point) => point.text).join(" "), /555-123-4567/);
});
