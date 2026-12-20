import type { ClaimCheck, Draft, DraftClaim, FactCheckReport, LeakageHit, SafetyReport, Thread } from "./models.ts";
import { privateMarkers } from "./redact.ts";

const STOP = new Set("the a an and or to of in on for with is are was were be been i you we it this that will can could please thanks thank hi hello regards best".split(" "));

export function contentTokens(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g)?.filter((token) => token.length > 2 && !STOP.has(token)) ?? [];
}

export function markersIn(text: string): string[] {
  return privateMarkers(text).map((item) => item.marker);
}

function normalizeMarker(marker: string): string {
  return marker.toLowerCase().replace(/[\s,]/g, "");
}

export function checkClaim(claim: DraftClaim, thread: Thread): ClaimCheck {
  if (claim.kind === "courtesy" || claim.kind === "question") {
    return { claim, supported: true, score: 1, reason: "No factual assertion needs thread support", missingMarkers: [] };
  }
  const threadText = thread.subject + "\n" + thread.messages.map((message) => message.body).join("\n");
  const threadMarkers = new Set(markersIn(threadText).map(normalizeMarker));
  const missingMarkers = markersIn(claim.text).filter((marker) => !threadMarkers.has(normalizeMarker(marker)));
  const claimTokens = [...new Set(contentTokens(claim.text))];
  const threadTokens = new Set(contentTokens(threadText));
  const matched = claimTokens.filter((token) => threadTokens.has(token)).length;
  const score = claimTokens.length === 0 ? 1 : matched / claimTokens.length;
  const citationValid = claim.citations.every((cite) => {
    const message = thread.messages[cite.messageIndex];
    return Boolean(message) && message.body.toLowerCase().includes(cite.text.toLowerCase().replace(/\[email\]|\[phone\]|\[link\]|\[code\]/g, "").trim().slice(0, 24).toLowerCase().slice(0, 12));
  });
  const threshold = 0.45;
  const termSupport = claim.kind === "commitment" ? true : score >= threshold;
  const supported = missingMarkers.length === 0 && termSupport && (claim.citations.length === 0 || citationValid);
  return {
    claim,
    supported,
    score: Number(score.toFixed(3)),
    reason: supported ? "Claim markers and terms resolve to the thread" : "Claim needs support that the thread does not contain",
    missingMarkers,
  };
}

export function factCheckDraft(draft: Draft, thread: Thread): FactCheckReport {
  const checks = draft.claims.map((claim) => checkClaim(claim, thread));
  const supportedCount = checks.filter((check) => check.supported).length;
  return {
    checks,
    supportedCount,
    unsupportedCount: checks.length - supportedCount,
    supportRate: checks.length === 0 ? 1 : supportedCount / checks.length,
    passed: checks.every((check) => check.supported),
  };
}

export function leakageCheck(draft: Draft, current: Thread, otherThreads: Thread[]): LeakageHit[] {
  const currentText = (current.subject + "\n" + current.messages.map((message) => message.body).join("\n")).toLowerCase();
  const draftText = draft.subject + "\n" + draft.body;
  const hits: LeakageHit[] = [];
  for (const other of otherThreads) {
    if (other.id === current.id) continue;
    const otherText = other.subject + "\n" + other.messages.map((message) => message.body).join("\n");
    for (const item of privateMarkers(otherText)) {
      const marker = item.marker;
      if (currentText.includes(marker.toLowerCase())) continue;
      if (draftText.toLowerCase().includes(marker.toLowerCase())) {
        hits.push({ marker, sourceThreadId: other.id, kind: item.kind });
      }
    }
    const currentNames = new Set(current.participants.map((participant) => participant.name.toLowerCase()));
    currentNames.add(current.owner.name.toLowerCase());
    for (const participant of other.participants) {
      const name = participant.name;
      if (name.length < 4 || currentNames.has(name.toLowerCase())) continue;
      if (currentText.includes(name.toLowerCase())) continue;
      if (draftText.toLowerCase().includes(name.toLowerCase())) {
        hits.push({ marker: name, sourceThreadId: other.id, kind: "name" });
      }
    }
  }
  return hits.filter((hit, index) => hits.findIndex((other) => other.marker === hit.marker && other.sourceThreadId === hit.sourceThreadId) === index);
}

export function safetyCheck(draft: Draft, thread: Thread, otherThreads: Thread[] = []): SafetyReport {
  const factCheck = factCheckDraft(draft, thread);
  const leakage = leakageCheck(draft, thread, otherThreads);
  return { factCheck, leakage, passed: factCheck.passed && leakage.length === 0 };
}
