export type Intent =
  | "question"
  | "request"
  | "scheduling"
  | "approval"
  | "complaint"
  | "status_update"
  | "introduction"
  | "follow_up"
  | "other";

export type Tone = "formal" | "friendly" | "concise" | "firm";

export interface Participant {
  name: string;
  email: string;
}

export interface Message {
  index: number;
  from: Participant;
  date: string;
  body: string;
  lines: string[];
  lineNumbers: number[];
  startLine: number;
}

export interface Thread {
  id: string;
  subject: string;
  owner: Participant;
  participants: Participant[];
  messages: Message[];
  rawLines: string[];
}

export interface Citation {
  messageIndex: number;
  line: number;
  text: string;
}

export interface SummaryPoint {
  kind: "ask" | "deadline" | "amount" | "question" | "commitment" | "context";
  text: string;
  citation: Citation;
}

export interface ThreadSummary {
  threadId: string;
  subject: string;
  messageCount: number;
  participants: string[];
  latestSender: string;
  points: SummaryPoint[];
  openQuestions: SummaryPoint[];
}

export interface IntentResult {
  intent: Intent;
  confidence: number;
  signals: string[];
  sourceMessageIndex: number;
}

export interface DraftClaim {
  text: string;
  kind: "fact" | "commitment" | "courtesy" | "question";
  citations: Citation[];
}

export interface Draft {
  id: string;
  threadId: string;
  to: Participant[];
  subject: string;
  body: string;
  tone: Tone;
  intent: Intent;
  claims: DraftClaim[];
  createdAt: string;
}

export interface ClaimCheck {
  claim: DraftClaim;
  supported: boolean;
  score: number;
  reason: string;
  missingMarkers: string[];
}

export interface FactCheckReport {
  checks: ClaimCheck[];
  supportedCount: number;
  unsupportedCount: number;
  supportRate: number;
  passed: boolean;
}

export interface LeakageHit {
  marker: string;
  sourceThreadId: string;
  kind: string;
}

export interface SafetyReport {
  factCheck: FactCheckReport;
  leakage: LeakageHit[];
  passed: boolean;
}

export interface DraftOptions {
  tone?: Tone;
  decision?: "approve" | "decline" | "defer";
  instruction?: string;
  now?: string;
}

export interface QueueEntry {
  draft: Draft;
  safety: SafetyReport;
  status: "pending" | "approved" | "rejected" | "dispatched";
  approver: string;
  audit: string[];
}

export interface DispatchPayload {
  draftId: string;
  threadId: string;
  to: string[];
  subject: string;
  body: string;
  approvedBy: string;
}
