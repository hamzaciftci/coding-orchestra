# Order contract and refund examples

Run from the repository root with Node and no external services.

```sh
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/compatible.json
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/next.json
node --test evals/tests/orders.test.mjs
```

The first comparison exits 0. The old client ignores new response fields. The second intentionally exits 1. It requires currency and language, replaces orderId with id, and emits a new status that the old reader cannot decode. Exit 2 means invalid input.

An old request is `{"orderId":"order-1"}`. Its reader accepts `{"orderId":"order-1","status":"paid"}`. The proposed new request is `{"orderId":"order-1","currency":"TRY","language":"tr"}`. A matching new response is `{"id":"order-1","status":"partially_refunded","refundedAmount":2500}`. Do not send this response to the old reader. Keep the legacy contract available while upgrading clients, and gate partial refunds until all affected readers have an agreed representation.

`refunds.mjs` simulates one order paid in 10,000 minor units. Each event is a versioned snapshot of the cumulative refund. A stale snapshot cannot lower the total. Each accepted revision queues one notification in the same commit. No money moves. For independent refund deltas use a deduplicated ledger instead. The tests run the same scenarios against a deliberately broken handler and a single-process transaction model. A green run means each regression was detected. Database isolation and delivery to an external consumer still need integration tests.
