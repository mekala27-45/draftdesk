import test from "node:test";
import assert from "node:assert/strict";
import { runEvaluation } from "../src/evaluate.ts";
import { DeterministicAdapter, validateAdapterDraft } from "../src/adapter.ts";
import { processThread, SAMPLE_THREAD } from "../src/desk.ts";
import { redact } from "../src/redact.ts";

test("evaluation gates pass", () => {
  const report = runEvaluation();
  assert.equal(report.cases, 18);
  assert.equal(report.intentAccuracy, 1);
  assert.equal(report.claimSupportRate, 1);
  assert.equal(report.leakageHits, 0);
  assert.equal(report.approvalGateRate, 1);
  assert.equal(report.passed, true);
});

test("adapter draft with invented citation is rejected", () => {
  const result = processThread(SAMPLE_THREAD);
  const adapter = new DeterministicAdapter();
  const draft = adapter.draft(result.thread, result.summary, result.intent);
  draft.claims[1].citations = [{ messageIndex: 99, line: 1, text: "invented" }];
  assert.throws(() => validateAdapterDraft(draft, result.thread), /missing message/);
});

test("redaction covers email phone link and code", () => {
  const result = redact("Mail maya@example.com, call 555-123-4567, open https://example.com/x, code: ABC-1234");
  assert.equal(result.emails, 1);
  assert.equal(result.phones, 1);
  assert.equal(result.links, 1);
  assert.equal(result.codes, 1);
  assert.doesNotMatch(result.text, /maya@example|555-123|example\.com\/x|ABC-1234/);
});
