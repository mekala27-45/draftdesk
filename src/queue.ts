import type { DispatchPayload, Draft, QueueEntry, SafetyReport } from "./models.ts";

export class ApprovalQueue {
  entries = new Map<string, QueueEntry>();

  enqueue(draft: Draft, safety: SafetyReport): QueueEntry {
    if (!safety.passed) {
      throw new Error("Draft blocked by safety check: unsupported claims or cross thread leakage");
    }
    if (this.entries.has(draft.id)) throw new Error("Draft already queued: " + draft.id);
    const entry: QueueEntry = {
      draft,
      safety,
      status: "pending",
      approver: "",
      audit: ["queued " + draft.id + " for thread " + draft.threadId],
    };
    this.entries.set(draft.id, entry);
    return entry;
  }

  approve(draftId: string, approver: string): QueueEntry {
    const entry = this.require(draftId);
    if (!approver.trim()) throw new Error("Named approver required");
    if (entry.status !== "pending") throw new Error("Only pending drafts can be approved");
    entry.status = "approved";
    entry.approver = approver.trim();
    entry.audit.push("approved by " + entry.approver);
    return entry;
  }

  reject(draftId: string, approver: string, reason = ""): QueueEntry {
    const entry = this.require(draftId);
    if (!approver.trim()) throw new Error("Named approver required");
    if (entry.status === "dispatched") throw new Error("Dispatched drafts cannot be rejected");
    entry.status = "rejected";
    entry.approver = approver.trim();
    entry.audit.push("rejected by " + entry.approver + (reason ? ": " + reason : ""));
    return entry;
  }

  dispatch(draftId: string): DispatchPayload {
    const entry = this.require(draftId);
    if (entry.status !== "approved") {
      entry.audit.push("dispatch blocked in status " + entry.status);
      throw new Error("Unapproved draft cannot be sent");
    }
    entry.status = "dispatched";
    entry.audit.push("payload prepared for " + entry.approver);
    return {
      draftId: entry.draft.id,
      threadId: entry.draft.threadId,
      to: entry.draft.to.map((participant) => participant.email || participant.name),
      subject: entry.draft.subject,
      body: entry.draft.body,
      approvedBy: entry.approver,
    };
  }

  pending(): QueueEntry[] {
    return [...this.entries.values()].filter((entry) => entry.status === "pending");
  }

  private require(draftId: string): QueueEntry {
    const entry = this.entries.get(draftId);
    if (!entry) throw new Error("Unknown draft: " + draftId);
    return entry;
  }
}
