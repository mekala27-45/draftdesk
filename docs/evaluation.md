# Evaluation

The evaluation set contains 18 labeled synthetic threads. Each intent class has two cases: question, request, scheduling, approval, complaint, status update, introduction, follow up, and other.

Every case runs the full desk flow with a decoy private thread containing a distinct name, amount, and code. The draft must stay clean of those markers.

## Metrics

- Intent accuracy: exact match against the labeled intent.
- Draft claim support: supported claims divided by all draft claims.
- Leakage hits: count of cross thread markers found in drafts. Target is zero.
- Approval gate rate: share of cases where dispatch before approval throws.

## Current result

- Cases: 18
- Intent accuracy: 1.000
- Draft claim support: 1.000
- Leakage hits: 0
- Approval gate rate: 1.000

Run it with `node src/cli.ts eval`. The command exits nonzero when a gate fails.
