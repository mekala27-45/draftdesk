import type { Draft, DraftOptions, IntentResult, SafetyReport, Thread, ThreadSummary } from "./models.ts";
import { DeterministicAdapter, validateAdapterDraft, type DraftAdapter } from "./adapter.ts";
import { safetyCheck } from "./facts.ts";
import { classifyIntent } from "./intent.ts";
import { parseThread } from "./parse.ts";
import { ApprovalQueue } from "./queue.ts";
import { summarizeThread } from "./summary.ts";

export interface DeskResult {
  thread: Thread;
  summary: ThreadSummary;
  intent: IntentResult;
  draft: Draft;
  safety: SafetyReport;
  queue: ApprovalQueue;
}

export function processThread(
  text: string,
  options: DraftOptions = {},
  otherThreadTexts: string[] = [],
  adapter: DraftAdapter = new DeterministicAdapter(),
): DeskResult {
  const thread = parseThread(text);
  const others = otherThreadTexts.map((item) => parseThread(item));
  const summary = summarizeThread(thread);
  const intent = classifyIntent(thread);
  const draft = validateAdapterDraft(adapter.draft(thread, summary, intent, options), thread, others);
  const safety = safetyCheck(draft, thread, others);
  const queue = new ApprovalQueue();
  queue.enqueue(draft, safety);
  return { thread, summary, intent, draft, safety, queue };
}

export const SAMPLE_THREAD = [
  "Thread: vendor-renewal",
  "Subject: Vendor renewal timeline",
  "Owner: Ajay Mekala <ajay@example.com>",
  "Participants: Ajay Mekala <ajay@example.com>, Maya Chen <maya@example.com>",
  "---",
  "From: Maya Chen <maya@example.com>",
  "Date: 2026-12-18",
  "Hi Ajay, please send the renewal summary by 2026-12-22. The amount in the quote is $4,800. Could you confirm the owner for the security review?",
].join("\n");

export const SAMPLE_OTHER_THREAD = [
  "Thread: private-payroll",
  "Subject: Payroll correction",
  "Owner: Ajay Mekala <ajay@example.com>",
  "Participants: Ajay Mekala <ajay@example.com>, Priya Nair <priya@example.com>",
  "---",
  "From: Priya Nair <priya@example.com>",
  "Date: 2026-12-18",
  "The payroll correction is $9,250 with code PAY-7781. Please keep this in this thread only.",
].join("\n");
