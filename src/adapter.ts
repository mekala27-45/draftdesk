import type { Draft, DraftOptions, IntentResult, Thread, ThreadSummary } from "./models.ts";
import { generateDraft } from "./draft.ts";
import { safetyCheck } from "./facts.ts";

export interface DraftAdapter {
  name: string;
  draft(thread: Thread, summary: ThreadSummary, intent: IntentResult, options?: DraftOptions): Draft;
}

export class DeterministicAdapter implements DraftAdapter {
  name = "deterministic";
  draft(thread: Thread, summary: ThreadSummary, intent: IntentResult, options: DraftOptions = {}): Draft {
    return generateDraft(thread, summary, intent, options);
  }
}

export function validateAdapterDraft(draft: Draft, thread: Thread, otherThreads: Thread[] = []): Draft {
  for (const claim of draft.claims) {
    for (const citation of claim.citations) {
      const message = thread.messages[citation.messageIndex];
      if (!message) throw new Error("Adapter draft cites a missing message");
      if (!message.body.toLowerCase().includes(citation.text.toLowerCase().slice(0, 20))) {
        throw new Error("Adapter draft citation does not resolve to thread text");
      }
    }
  }
  const safety = safetyCheck(draft, thread, otherThreads);
  if (!safety.passed) throw new Error("Adapter draft failed fact or leakage validation");
  return draft;
}
