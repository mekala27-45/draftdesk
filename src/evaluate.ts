import type { Intent } from "./models.ts";
import { processThread, SAMPLE_OTHER_THREAD } from "./desk.ts";

interface Case {
  id: string;
  subject: string;
  body: string;
  intent: Intent;
}

const CASES: Case[] = [
  { id: "q1", subject: "Report timing", body: "What time will the report be ready?", intent: "question" },
  { id: "q2", subject: "Access scope", body: "How does the access scope work for reviewers?", intent: "question" },
  { id: "r1", subject: "Renewal summary", body: "Please send the renewal summary by 2026-12-22.", intent: "request" },
  { id: "r2", subject: "Deck copy", body: "Could you share the final deck copy with the team?", intent: "request" },
  { id: "s1", subject: "Planning session", body: "Can we schedule a meeting and check calendar availability for Tuesday?", intent: "scheduling" },
  { id: "s2", subject: "Call move", body: "Please reschedule the call and send a new invite for the time slot.", intent: "scheduling" },
  { id: "a1", subject: "Budget sign off", body: "Please approve the budget of $4,800 and give sign off today.", intent: "approval" },
  { id: "a2", subject: "Release permission", body: "We need approval and permission to go ahead with the release.", intent: "approval" },
  { id: "c1", subject: "Service outage", body: "I am frustrated by the outage and the broken export. This complaint needs escalation.", intent: "complaint" },
  { id: "c2", subject: "Refund concern", body: "I am unhappy and disappointed. Please review the refund for the failed order.", intent: "complaint" },
  { id: "u1", subject: "Migration update", body: "Status update: migration completed and the milestone shipped.", intent: "status_update" },
  { id: "u2", subject: "Release progress", body: "Progress note: the service deployed and testing finished.", intent: "status_update" },
  { id: "i1", subject: "Introduction", body: "I am introducing Sara Lee and connecting you for the data review.", intent: "introduction" },
  { id: "i2", subject: "New contact", body: "Pleased to connect you with the platform lead for an introduction.", intent: "introduction" },
  { id: "f1", subject: "Open item", body: "Following up on the open item. Any update from your side?", intent: "follow_up" },
  { id: "f2", subject: "Reminder", body: "Checking in with a reminder on the pending review.", intent: "follow_up" },
  { id: "o1", subject: "Notes", body: "The notes from the workshop are attached for reading.", intent: "other" },
  { id: "o2", subject: "Office hours", body: "Office hours move to the main hall next month.", intent: "other" },
];

function threadText(item: Case): string {
  return [
    "Thread: " + item.id,
    "Subject: " + item.subject,
    "Owner: Ajay Mekala <ajay@example.com>",
    "Participants: Ajay Mekala <ajay@example.com>, Maya Chen <maya@example.com>",
    "---",
    "From: Maya Chen <maya@example.com>",
    "Date: 2026-12-18",
    item.body,
  ].join("\n");
}

export interface EvalReport {
  cases: number;
  intentAccuracy: number;
  claimSupportRate: number;
  leakageHits: number;
  approvalGateRate: number;
  passed: boolean;
}

export function runEvaluation(): EvalReport {
  let intentCorrect = 0;
  let supported = 0;
  let claims = 0;
  let leakageHits = 0;
  let gateHeld = 0;
  for (const item of CASES) {
    const result = processThread(threadText(item), { tone: "friendly" }, [SAMPLE_OTHER_THREAD]);
    if (result.intent.intent === item.intent) intentCorrect += 1;
    supported += result.safety.factCheck.supportedCount;
    claims += result.draft.claims.length;
    leakageHits += result.safety.leakage.length;
    try {
      result.queue.dispatch(result.draft.id);
    } catch {
      gateHeld += 1;
    }
  }
  const report: EvalReport = {
    cases: CASES.length,
    intentAccuracy: intentCorrect / CASES.length,
    claimSupportRate: claims === 0 ? 1 : supported / claims,
    leakageHits,
    approvalGateRate: gateHeld / CASES.length,
    passed: false,
  };
  report.passed = report.intentAccuracy === 1 && report.claimSupportRate === 1 && report.leakageHits === 0 && report.approvalGateRate === 1;
  return report;
}
