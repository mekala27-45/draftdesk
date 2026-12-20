import test from "node:test";
import assert from "node:assert/strict";
import { processThread, SAMPLE_THREAD } from "../src/desk.ts";
import { ApprovalQueue } from "../src/queue.ts";

test("unapproved dispatch throws and audit records block", () => {
  const result = processThread(SAMPLE_THREAD);
  assert.throws(() => result.queue.dispatch(result.draft.id), /Unapproved/);
  assert.match(result.queue.entries.get(result.draft.id)?.audit.join(" ") ?? "", /dispatch blocked/);
});

test("named approval prepares payload only", () => {
  const result = processThread(SAMPLE_THREAD);
  assert.throws(() => result.queue.approve(result.draft.id, " "), /Named approver/);
  result.queue.approve(result.draft.id, "Ajay Mekala");
  const payload = result.queue.dispatch(result.draft.id);
  assert.equal(payload.approvedBy, "Ajay Mekala");
  assert.equal(payload.to[0], "maya@example.com");
  assert.throws(() => result.queue.dispatch(result.draft.id), /Unapproved/);
});

test("rejected draft cannot dispatch", () => {
  const result = processThread(SAMPLE_THREAD);
  result.queue.reject(result.draft.id, "Ajay Mekala", "tone");
  assert.throws(() => result.queue.dispatch(result.draft.id), /Unapproved/);
});

test("unsafe draft cannot enter queue", () => {
  const result = processThread(SAMPLE_THREAD);
  const queue = new ApprovalQueue();
  assert.throws(() => queue.enqueue(result.draft, { ...result.safety, passed: false }), /safety check/);
});
