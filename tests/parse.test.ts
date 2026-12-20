import test from "node:test";
import assert from "node:assert/strict";
import { latestInbound, parseParticipant, parseThread } from "../src/parse.ts";
import { SAMPLE_THREAD } from "../src/desk.ts";

test("parses headers participants and messages", () => {
  const thread = parseThread(SAMPLE_THREAD);
  assert.equal(thread.id, "vendor-renewal");
  assert.equal(thread.subject, "Vendor renewal timeline");
  assert.equal(thread.owner.name, "Ajay Mekala");
  assert.equal(thread.participants.length, 2);
  assert.equal(thread.messages.length, 1);
  assert.equal(latestInbound(thread).from.name, "Maya Chen");
});

test("parses participant forms", () => {
  assert.deepEqual(parseParticipant("Maya Chen <MAYA@example.com>"), { name: "Maya Chen", email: "maya@example.com" });
  assert.equal(parseParticipant("maya@example.com").name, "maya");
  assert.equal(parseParticipant("Maya Chen").email, "");
});

test("rejects empty thread", () => {
  assert.throws(() => parseThread("Subject: Empty"), /no messages/);
});

test("latest inbound skips owner reply", () => {
  const text = SAMPLE_THREAD + "\n---\nFrom: Ajay Mekala <ajay@example.com>\nDate: 2026-12-19\nI will check.";
  assert.equal(latestInbound(parseThread(text)).from.name, "Maya Chen");
});
