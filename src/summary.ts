import type { Citation, SummaryPoint, Thread, ThreadSummary } from "./models.ts";
import { latestInbound } from "./parse.ts";
import { redact } from "./redact.ts";

export function splitSentences(text: string): string[] {
  return text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]?/g)?.map((part) => part.trim()).filter(Boolean) ?? [];
}

function citation(thread: Thread, messageIndex: number, sentence: string): Citation {
  const message = thread.messages[messageIndex];
  const lineOffset = message.lines.findIndex((line) => line.includes(sentence.slice(0, 32)));
  return { messageIndex, line: message.lineNumbers[Math.max(0, lineOffset)] ?? message.startLine, text: redact(sentence).text };
}

export function summarizeThread(thread: Thread): ThreadSummary {
  const points: SummaryPoint[] = [];
  const openQuestions: SummaryPoint[] = [];
  for (const message of thread.messages) {
    for (const sentence of splitSentences(message.body)) {
      const cite = citation(thread, message.index, sentence);
      const clean = redact(sentence).text;
      if (sentence.includes("?")) openQuestions.push({ kind: "question", text: clean, citation: cite });
      if (/\b(please|could you|can you|need|send|share|provide|confirm|approve|schedule)\b/i.test(sentence)) {
        points.push({ kind: "ask", text: clean, citation: cite });
      }
      if (/\b(by|before|deadline|due)\b.*\b(\d{4}-\d{2}-\d{2}|monday|tuesday|wednesday|thursday|friday|tomorrow)\b/i.test(sentence)) {
        points.push({ kind: "deadline", text: clean, citation: cite });
      }
      if (/\$\s?\d|\b\d[\d,]*\s?(dollars|usd)\b/i.test(sentence)) {
        points.push({ kind: "amount", text: clean, citation: cite });
      }
      if (/\bI will\b|\bwe will\b|\bI can\b/i.test(sentence)) {
        points.push({ kind: "commitment", text: clean, citation: cite });
      }
    }
  }
  if (points.length === 0) {
    const latest = latestInbound(thread);
    const first = splitSentences(latest.body)[0] ?? latest.body;
    points.push({ kind: "context", text: redact(first).text, citation: citation(thread, latest.index, first) });
  }
  const unique = points.filter((point, index) => points.findIndex((other) => other.text === point.text && other.kind === point.kind) === index);
  return {
    threadId: thread.id,
    subject: thread.subject,
    messageCount: thread.messages.length,
    participants: thread.participants.map((participant) => participant.name),
    latestSender: latestInbound(thread).from.name,
    points: unique.slice(0, 8),
    openQuestions: openQuestions.slice(0, 5),
  };
}

export function formatSummary(summary: ThreadSummary): string {
  const lines = [
    "Thread " + summary.threadId + ": " + summary.subject,
    "Messages: " + summary.messageCount + ". Latest sender: " + summary.latestSender + ".",
  ];
  for (const point of summary.points) {
    lines.push("- " + point.kind + ": " + point.text + " [message " + (point.citation.messageIndex + 1) + ", line " + point.citation.line + "]");
  }
  return lines.join("\n");
}
