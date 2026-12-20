# draftdesk

Inbox assistant in TypeScript for drafting replies with thread summaries, intent classes, tone controls, fact checks against the source thread, cross thread leakage guards, and a named approval queue.

Live demo: https://mekala27-45.github.io/draftdesk/

The core is deterministic and offline. A model adapter interface is included for a future drafting backend, and every adapter draft must pass citation, fact, and leakage validation before it can enter the queue. Nothing is sent by this project. Approval prepares a payload only.

## Try the inbox

Open the [practice inbox](https://mekala27-45.github.io/draftdesk/) and
choose the amount citation. Change the quote to $4 and check whether the
reply can enter review. Restore the draft, queue it and enter a reviewer
name. Preparing a payload shows the approved text locally, once.

The browser uses the CLI parser, classifier, draft generator and approval
queue. After manual edits it checks structured markers and cross-thread
leakage. Original claim records apply only to the original wording.
Reviewers still need to verify meaning, promises and omissions. Each thread
keeps its current draft in memory. Refreshing the page clears this state.

Rebuild the offline HTML with `node inbox/build.mjs` after changing the
TypeScript modules or inbox files. Verify with `node inbox/build.mjs --check`.

## Run

```bash
node --test
node src/cli.ts eval
node src/cli.ts demo
node src/cli.ts analyze examples/vendor-renewal.txt formal
```

Node 22 or newer. No npm dependencies.

## Thread format

```text
Thread: vendor-renewal
Subject: Vendor renewal timeline
Owner: Ajay Mekala <ajay@example.com>
Participants: Ajay Mekala <ajay@example.com>, Maya Chen <maya@example.com>
---
From: Maya Chen <maya@example.com>
Date: 2026-12-18
Please send the renewal summary by 2026-12-22.
```

## What it does

- Parses headers, participants, messages, dates, and source line numbers.
- Summarizes asks, deadlines, amounts, commitments, and open questions with citations.
- Classifies the latest inbound intent: question, request, scheduling, approval, complaint, status update, introduction, follow up, or other.
- Drafts in formal, friendly, concise, or firm tone.
- Keeps approval decisions explicit. An approval line appears only when the caller selects approve or decline.
- Fact checks draft claims against the thread. Unsupported amounts, dates, codes, and weak term support are flagged.
- Checks other threads for private markers and names. A marker from another thread in the draft blocks queue entry.
- Redacts email addresses, phone numbers, links, and codes in summaries.
- Holds every draft in a pending queue. Dispatch before named approval throws. Approved dispatch returns a payload and sends nothing.

## Evaluation

The labeled set has 18 synthetic threads, two per intent class, each checked against a decoy private thread.

- Intent accuracy: 1.000
- Draft claim support: 1.000
- Leakage hits: 0
- Approval gate rate: 1.000

## Layout

- `src/parse.ts` thread parser and latest inbound selection
- `src/summary.ts` cited summary points
- `src/intent.ts` intent scoring with signals
- `src/draft.ts` tone aware draft generation with claim records
- `src/facts.ts` fact checks and leakage checks
- `src/queue.ts` approval queue and payload gate
- `src/adapter.ts` adapter interface and validation
- `src/evaluate.ts` labeled evaluation set
- `src/cli.ts` demo, evaluation, and file analysis commands

## Limits

- The parser expects the documented text format, not raw mailbox exports.
- Intent scoring is rule based and tuned for clear workplace mail.
- Fact support is a guardrail, not proof that a reply is complete or wise.
- A human approver remains responsible for the final send decision outside this project.

## Roadmap

- Mailbox export importers behind the same thread model.
- Per sender tone profiles with explicit user control.
- Draft diff view in the approval queue.
- Larger labeled evaluation set with ambiguous intents.
