# Architecture

## Flow

1. Parse one thread into owner, participants, messages, and source lines.
2. Summarize asks, deadlines, amounts, commitments, and open questions with citations.
3. Classify the latest inbound message into one intent class with matched signals.
4. Generate a draft for the selected tone. Each body sentence that matters is also stored as a claim record.
5. Validate the draft. Citations must resolve, factual markers must exist in the thread, and private markers from other threads must not appear.
6. Queue the draft as pending. A named approver can approve or reject it.
7. Dispatch returns a payload only after approval. There is no mail transport in the codebase.

## Boundaries

- Generation receives one thread. Other threads enter only the leakage checker, never the draft generator.
- The adapter interface can replace deterministic drafting, but validation stays outside the adapter.
- Approval state lives in the queue, not in the draft body.
- Redaction applies to summaries and quoted thread detail. Recipient addresses stay in structured fields for the payload.

## Failure behavior

- Empty threads fail at parse time.
- Unsafe drafts fail before queue entry.
- Unknown drafts, blank approvers, repeat dispatch, and unapproved dispatch throw errors.
- Evaluation gates fail with a nonzero exit code when any metric drops.
