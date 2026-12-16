# Applying a partial refund snapshot

## Establish the event semantics

Assume a verified provider event for one order paid in 10,000 minor units. Event A carries revision 1 and cumulative `refundedAmount` 2,500. Event B carries revision 2 and cumulative 10,000. The order moves from `paid` to `partially_refunded` to `refunded`. Receiving B first should leave it fully refunded. Adding both amounts would overstate the refund.

Use this ordering rule only when the source guarantees a per-order revision and cumulative, nondecreasing totals. For independent deltas, post each unique refund ID once to a ledger and derive the sum. If order is ambiguous, reconcile with an authoritative snapshot before applying anything. A notification records an existing refund. Processing it must never initiate another payment.

## Commit once and recover

1. Verify the event, account, order and currency. Reject unsafe integers, negative totals and amounts above the captured amount.
2. Inside one transaction claim a unique provider/account/event key, lock the order or use a conditional version update, and reread the current revision. Skip a duplicate or stale snapshot. Investigate conflicting data for the same revision.
3. Update the cumulative total and status. Insert an outbox entry keyed by the business transition in the same transaction. A failure rolls back the claim, update and notification together.
4. Acknowledge only after commit. A lost acknowledgement causes redelivery. Return the stored result without repeating the transition. Retry the outbox independently using an idempotent recipient.

Test both crash boundaries. Verify the persisted amount and notification count through a second connection. In-memory locks do not protect separate serverless instances.
