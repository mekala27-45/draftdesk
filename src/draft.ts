import type { Citation, Draft, DraftClaim, DraftOptions, IntentResult, Thread, ThreadSummary, Tone } from "./models.ts";
import { firstName, latestInbound } from "./parse.ts";
import { redact } from "./redact.ts";

function greeting(tone: Tone, name: string): string {
  if (tone === "formal") return "Dear " + name + ",";
  if (tone === "concise") return "Hi " + name + ",";
  return "Hi " + name + ",";
}

function closing(tone: Tone, owner: string): string {
  if (tone === "formal") return "Regards,\n" + owner;
  if (tone === "firm") return "Regards,\n" + owner;
  if (tone === "concise") return "Thanks,\n" + owner;
  return "Best,\n" + owner;
}

function cleanPoint(text: string): string {
  return redact(text).text.replace(/\s+/g, " ").trim();
}

export function generateDraft(thread: Thread, summary: ThreadSummary, intent: IntentResult, options: DraftOptions = {}): Draft {
  const tone = options.tone ?? "friendly";
  const latest = latestInbound(thread);
  const recipient = latest.from;
  const ask = summary.points.find((point) => point.kind === "ask") ?? summary.points[0];
  const deadline = summary.points.find((point) => point.kind === "deadline");
  const amount = summary.points.find((point) => point.kind === "amount");
  const cite: Citation[] = ask ? [ask.citation] : [];
  const claims: DraftClaim[] = [];
  const lines: string[] = [greeting(tone, firstName(recipient.name)), ""];
  const add = (text: string, kind: DraftClaim["kind"], citations: Citation[] = cite) => {
    lines.push(text);
    claims.push({ text, kind, citations });
  };

  const subjectRef = thread.subject.replace(/^re:\s*/i, "");
  if (intent.intent === "complaint") {
    add("Thank you for flagging this. I am sorry for the trouble described in your note about " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("I will review the next step and follow up with a clear update.", "commitment");
  } else if (intent.intent === "scheduling") {
    add("Thank you for the scheduling note on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("Please confirm the timezone for the proposed time, and I will lock the calendar hold after that confirmation.", "question");
  } else if (intent.intent === "approval") {
    add("Thank you for sending the approval request on " + subjectRef + ".", "courtesy");
    if (amount) add("Thread amount: " + cleanPoint(amount.text), "fact", [amount.citation]);
    if (options.decision === "approve") add("Approved to proceed as described in the thread.", "commitment");
    else if (options.decision === "decline") add("I cannot approve this as described, and I will share the reason in a follow up note.", "commitment");
    else add("I will review the request and confirm the decision before any next step starts.", "commitment");
  } else if (intent.intent === "request") {
    add("Thank you for the request on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add(deadline ? "I will work to the timing noted in the thread and confirm once it is ready." : "I will prepare the response and confirm once it is ready.", "commitment", deadline ? [deadline.citation] : cite);
  } else if (intent.intent === "question") {
    add("Thank you for the question on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("I will confirm the remaining detail rather than guess, then send a complete answer.", "commitment");
  } else if (intent.intent === "status_update") {
    add("Thank you for the status update on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("Please keep the next milestone in this thread so the record stays in one place.", "question");
  } else if (intent.intent === "introduction") {
    add("Thank you for the introduction on " + subjectRef + ".", "courtesy");
    add("I will reply with a short background note and a suggested next step.", "commitment");
  } else if (intent.intent === "follow_up") {
    add("Thank you for following up on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("I will check the current state and send an update in this thread.", "commitment");
  } else {
    add("Thank you for your note on " + subjectRef + ".", "courtesy");
    if (ask) add("Thread detail: " + cleanPoint(ask.text), "fact");
    add("I will review it and follow up here.", "commitment");
  }

  if (options.instruction) {
    add("Next step from my side: " + options.instruction.replace(/\.*$/, "") + ".", "commitment", []);
  }
  if (tone === "firm") add("Please keep replies in this thread so the decision record stays complete.", "question", []);
  lines.push("", closing(tone, thread.owner.name));
  const body = lines.join("\n");
  return {
    id: "draft-" + thread.id + "-" + intent.intent,
    threadId: thread.id,
    to: [recipient],
    subject: "Re: " + subjectRef,
    body,
    tone,
    intent: intent.intent,
    claims,
    createdAt: options.now ?? "2026-12-19T00:00:00.000Z",
  };
}
