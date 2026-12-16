# Can we release partial refunds?

[Türkçe](refunds.tr.md) · [Run the example](../../README.md#review-a-change-before-release)

**Decision: keep the new status disabled.** The compatible contract can ship separately. Some clients still need to learn what a partial refund means.

This sample report uses the synthetic order examples introduced in v2.1.0. The UI and transaction examples are isolated exercises. No customer data, payment network or live order was involved.

## What changed

An existing client sends `{"orderId":"order-1"}` and recognizes `paid` and `refunded`. The proposed endpoint requires two more inputs, replaces the response identifier and can emit `partially_refunded`. Even a successful HTTP response can break this client.

| Evidence | Initial proposal | Staged change |
|---|---|---|
| [Request and response](../../evals/fixtures/order-contract/) | `next.json` breaks the old contract, exit 1 | `compatible.json` preserves existing fields and adds an optional amount, exit 0 |
| [Replay tests](../../evals/tests/orders.test.mjs) | The faulty handler fails on repeats, reordering, concurrency and interrupted processing | The transaction model passes those cases in memory |
| [Browser](../../evals/fixtures/order-ui/) | The first submission fails deliberately | Input survives and keyboard focus moves to the result on retry |
| Real database and client rollout | Unverified | Unverified |

## What the user sees

<img src="refund-360-error.png" width="260" alt="The failed request keeps the reason and restores keyboard focus to it"> <img src="refund-360-success.png" width="260" alt="The retry succeeds and keyboard focus moves to the confirmation">

The local Chromium run covered empty, loading, error and success at 360 and 1440 pixels. These two mobile captures show the recovery path. A received request is not proof of a completed refund.

## Release sequence

1. Keep the original response ID and old status values. Accept the original request shape.
2. Ship readers that understand the new status. Identify any external readers missing from the Git review.
3. Verify database isolation, event replay and the expected health response on an authorized preview. Record the commit and the tests that ran.
4. Enable the status only after the remaining checks pass. To roll back, stop producing it and keep readers able to show previously recorded values.

If order code changes, use [the evidence handoff](../../skills/production-delivery/references/change-review.md) to identify which results need another check.
