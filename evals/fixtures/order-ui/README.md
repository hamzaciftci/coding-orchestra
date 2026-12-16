# Partial refund form

Open `index.html` locally. Tab into the reason field, enter sample text and submit. The first attempt fails deliberately. Check that the reason survives and focus returns to the field. Retry and confirm that the success message receives focus. No payment is sent.

With Playwright and Chromium already available to Node, run from the repository root using a fresh output directory.

```bash
node evals/fixtures/order-ui/check.mjs --screenshots evals/results/local/refund-01
```

The offline browser checks each state at 360 and 1440 px and saves eight screenshots without overwriting existing files. Review the PNGs for visual quality. Add `--evidence` to emit the raw JSON array instead of the verdict. Save it as UTF-8 and run `node skills/frontend-engineering/scripts/ui-report.mjs evidence.json` to recheck the recorded observations. Missing images in a screenshot-backed run make the report unverified.

Set `ORCHESTRA_UI_BROWSER=1` to include the real browser pass in `node --test evals/tests/ui.test.mjs`. Without Playwright, use the manual steps and the evidence format in the frontend skill. The demo covers local interactions only. Verify the application's refund and authorization logic separately.
