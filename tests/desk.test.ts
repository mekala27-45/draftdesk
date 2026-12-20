import test from "node:test";
import assert from "node:assert/strict";
import { processThread, SAMPLE_OTHER_THREAD, SAMPLE_THREAD } from "../src/desk.ts";
import { summarizeThread } from "../src/summary.ts";
import { parseThread } from "../src/parse.ts";

test("summary separates asks deadlines amounts and questions", () => {
  const summary = summarizeThread(parseThread(SAMPLE_THREAD));
  assert.ok(summary.points.some((point) => point.kind === "ask"));
  assert.ok(summary.points.some((point) => point.kind === "deadline"));
  assert.ok(summary.points.some((point) => point.kind === "amount"));
  assert.equal(summary.openQuestions.length, 1);
  assert.equal(summary.points[0].citation.line, 8);
});

test("firm tone adds record keeping line", () => {
  assert.match(processThread(SAMPLE_THREAD, { tone: "firm" }).draft.body, /decision record/);
});

test("instruction becomes commitment claim", () => {
  const result = processThread(SAMPLE_THREAD, { instruction: "send the security review owner" });
  assert.match(result.draft.body, /Next step from my side/);
  assert.equal(result.safety.passed, true);
});

test("process queues pending draft only", () => {
  const result = processThread(SAMPLE_THREAD, {}, [SAMPLE_OTHER_THREAD]);
  assert.equal(result.queue.pending().length, 1);
  assert.equal(result.queue.pending()[0].status, "pending");
});

test("decline decision is explicit", () => {
  const text = SAMPLE_THREAD.replace("please send", "please approve");
  assert.match(processThread(text, { decision: "decline" }).draft.body, /cannot approve/);
});
