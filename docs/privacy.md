# Privacy and safety

## Cross thread rule

Private details from other threads must never leak into a draft. The checker collects email addresses, phone numbers, amounts, dates, codes, and participant names from other threads. When a marker is absent from the current thread and present in the draft, queue entry is blocked.

Names shared by both threads, including the mailbox owner, are not treated as leakage. That keeps normal greetings and signatures from creating false blocks.

## Fact rule

Draft claims are checked against the current thread:

- Amounts, dates, codes, email addresses, and phone numbers must resolve to thread markers.
- Factual claims need enough content term overlap with the thread.
- Courtesy lines and questions carry no factual assertion.
- Commitments may introduce a next step, but invented markers inside a commitment still fail.

## Approval rule

No draft sends itself. The queue starts pending, approval needs a named approver, and dispatch before approval throws. Approved dispatch returns a structured payload for a separate sending system owned by the user.

## Redaction

Summaries redact email addresses, phone numbers, links, and labeled codes. Examples use reserved example addresses and synthetic amounts.
