# Refund regression cases

Use a disposable order paid in 10,000 minor units. A and B are separate verified snapshots for that order with increasing revisions and cumulative totals of 2,500 and 10,000. Count committed notification intents, including after a simulated restart.

| Delivery | Expected result |
|---|---|
| A, A | 2,500, `partially_refunded`, one notification |
| B, A | 10,000, `refunded`, only B recorded as a transition |
| A in two workers | Both read the original state, only one commits a transition |
| A paused after read, B commits, A resumes | Remains fully refunded, only B queued |
| Stop before commit, retry A | No partial writes before retry, one committed effect after |
| Stop after commit before acknowledgement, retry A | One notification across both attempts |
| A, B | 10,000 total, two accepted transitions |
| Invalid total or unrelated order | No amount, status or outbox change |

Pause workers at a controlled barrier instead of sleeping. Demonstrate the regression by running each replay case against an intentionally faulty implementation in a test fixture. Then run it against the corrected handler. Verify durable state on a fresh database connection. A single-process model cannot establish isolation between database sessions.
