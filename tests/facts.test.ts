import test from "node:test";
import assert from "node:assert/strict";
import { processThread, SAMPLE_OTHER_THREAD, SAMPLE_THREAD } from "../src/desk.ts";
import { factCheckDraft, leakageCheck, safetyCheck } from "../src/facts.ts";
import { parseThread } from "../src/parse.ts";

test("unsupported amount claim is flagged", () => {
  const result = processThread(SAMPLE_THREAD);
  const draft = { ...result.draft, claims: [{ text: "The approved budget is $99,000.", kind: "fact" as const, citations: [] }] };
  const report = factCheckDraft(draft, result.thread);
  assert.equal(report.passed, false);
  assert.deepEqual(report.checks[0].missingMarkers, ["$99,000"]);
});

test("cross thread private markers are leakage", () => {
  const result = processThread(SAMPLE_THREAD, {}, [SAMPLE_OTHER_THREAD]);
  const draft = { ...result.draft, body: result.draft.body + "\nPriya Nair noted $9,250 and PAY-7781." };
  const hits = leakageCheck(draft, result.thread, [parseThread(SAMPLE_OTHER_THREAD)]);
  assert.ok(hits.length >= 3);
  assert.equal(safetyCheck(draft, result.thread, [parseThread(SAMPLE_OTHER_THREAD)]).passed, false);
});

test("normal draft has zero leakage from decoy thread", () => {
  const result = processThread(SAMPLE_THREAD, {}, [SAMPLE_OTHER_THREAD]);
  assert.equal(result.safety.leakage.length, 0);
  assert.doesNotMatch(result.draft.body, /Priya|9,250|PAY-7781/);
});

test("courtesy and question claims need no fact support", () => {
  const result = processThread(SAMPLE_THREAD);
  const draft = { ...result.draft, claims: [
    { text: "Thank you for the note.", kind: "courtesy" as const, citations: [] },
    { text: "Please confirm the timezone.", kind: "question" as const, citations: [] },
  ] };
  assert.equal(factCheckDraft(draft, result.thread).supportRate, 1);
});
