import test from "node:test";
import assert from "node:assert/strict";
import { classifyIntent } from "../src/intent.ts";
import { parseThread } from "../src/parse.ts";

function intent(body: string): string {
  return classifyIntent(parseThread([
    "Thread: t", "Subject: Note", "Owner: Ajay Mekala <ajay@example.com>",
    "Participants: Ajay Mekala <ajay@example.com>, Maya Chen <maya@example.com>", "---",
    "From: Maya Chen <maya@example.com>", "Date: 2026-12-18", body,
  ].join("\n"))).intent;
}

test("classifies core intents", () => {
  assert.equal(intent("What time is the review?"), "question");
  assert.equal(intent("Please send the summary."), "request");
  assert.equal(intent("Can we schedule a meeting and check calendar availability?"), "scheduling");
  assert.equal(intent("Please approve and sign off."), "approval");
  assert.equal(intent("I am frustrated by the outage."), "complaint");
  assert.equal(intent("Status update: work completed."), "status_update");
  assert.equal(intent("I am introducing Sara and connecting you."), "introduction");
  assert.equal(intent("Following up. Any update?"), "follow_up");
  assert.equal(intent("Notes are attached."), "other");
});

test("complaint outranks generic request wording", () => {
  assert.equal(intent("Please fix this broken export. I am unhappy."), "complaint");
});

test("signals and confidence are reported", () => {
  const result = classifyIntent(parseThread([
    "Thread: t", "Subject: Budget", "Owner: Ajay Mekala <ajay@example.com>", "---",
    "From: Maya Chen <maya@example.com>", "Date: 2026-12-18", "Please approve the budget.",
  ].join("\n")));
  assert.ok(result.confidence > 0.5);
  assert.ok(result.signals.length > 0);
});
