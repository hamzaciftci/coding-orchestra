// One synthetic order. Each event carries a cumulative total and an order-local
// revision, never a delta. No payment calls. The store survives handler restarts.
export function createStore() {
  return {
    orderId: "order-1", paidAmount: 10000, refundedAmount: 0, status: "paid",
    revision: 0, seen: new Set(), outbox: [],
  };
}

function status(amount, paid) {
  return amount === 0 ? "paid" : amount === paid ? "refunded" : "partially_refunded";
}

// Deliberately wrong: writes state before its notification, accepts stale
// snapshots and makes no atomic claim when two workers process one event.
export async function broken(store, event, hooks = {}) {
  await hooks.afterRead?.();
  store.revision = event.revision;
  store.refundedAmount = event.refundedAmount;
  store.status = status(store.refundedAmount, store.paidAmount);
  hooks.beforeCommit?.();
  store.outbox.push(event.id);
  hooks.afterCommit?.();
}

// Model a conditional transaction using one synchronous commit in one JS process.
// A real multi-worker implementation needs database constraints and isolation.
export async function apply(store, event, hooks = {}) {
  const { id, orderId, revision, refundedAmount } = event;
  if (orderId !== store.orderId || typeof id !== "string" || !id ||
      !Number.isSafeInteger(revision) || revision < 1 ||
      !Number.isSafeInteger(refundedAmount) || refundedAmount < 0 || refundedAmount > store.paidAmount) {
    throw new Error("invalid snapshot");
  }
  if (store.seen.has(id)) return "duplicate";
  await hooks.afterRead?.();
  // Recheck after the worker can have yielded. No async gap until commit.
  if (store.seen.has(id)) return "duplicate";
  if (revision <= store.revision) return "stale";
  if (refundedAmount < store.refundedAmount) throw new Error("decreasing refund total");
  const transaction = {
    revision, refundedAmount, status: status(refundedAmount, store.paidAmount),
    seen: new Set([...store.seen, id]), outbox: [...store.outbox, id],
  };
  hooks.beforeCommit?.();
  Object.assign(store, transaction);
  hooks.afterCommit?.();
  return "applied";
}
