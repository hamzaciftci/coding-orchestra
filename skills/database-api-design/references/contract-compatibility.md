# Can the old client keep working?

## Compare two contracts locally

Save this as `old.json`. To make `next.json`, copy it and add `"partially_refunded"` to the response enum. Run `node scripts/compare-contracts.mjs old.json next.json` in the skill directory. The old request still fits, but the new server can return a status the old reader rejects.

```json
{
  "unknownResponseFields": "ignore",
  "request": { "orderId": { "type": "string", "required": true } },
  "response": { "status": { "type": "string", "required": true, "enum": ["paid", "refunded"] } }
}
```

Describe one endpoint and one response variant at a time. Use flat maps of named fields in both directions. Set `required` explicitly. Supported types are `string`, `integer`, `number` and `boolean`. A string enum lists all accepted values. Use `renamedFrom` on the replacement field to document a rename.

The old client's `unknownResponseFields` policy can be `ignore` or `reject`. Omit it if uncertain. Never infer it from one successful request. Compare all deployed consumer versions separately.

| Change | Effect on old clients |
|---|---|
| Optional request field | Compatible if omission preserves behavior |
| Required input added, or optional input becomes required | Old requests may fail |
| Response field added | Depends on the reader policy, even for an optional field |
| Required output removed or made optional | Old readers may fail |
| Enum widened | Old inputs still fit. Old output readers may reject new values |
| Rename | Keep the old name available during the transition |

Exit 0 means structurally compatible within this model. Exit 1 flags `breaking` or `review`. Unknown constraints, nested types and undocumented reader behavior require review. Exit 2 means unusable input. This tool does not infer defaults, nullability, semantics, version negotiation or behavior from example payloads. Test these against a real decoder and request handler.

## Rollout and recovery

1. Inventory clients and jobs. Capture an old request, its expected result and a decoder test. Agree on money units and the meaning of every status.
2. Expand storage and accept both field names. Reject conflicting values. Keep the old response shape for strict readers. Deploy readers that recognize `partially_refunded` before any writer emits it.
3. Enable the new response for upgraded readers. Gate the feature if the old client has no truthful representation. Check missing inputs, unknown values and decoder failures by version.
4. Retire the old shape only after migration evidence and approval. On failure disable new writes, keep dual reads and reconcile existing refunds. Never erase financial events during rollback.
