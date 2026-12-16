#!/usr/bin/env node
// Optional offline demo. Use an existing Playwright + Chromium, never download one.
// Pass --evidence to emit the input array for ui-report.mjs instead of the summary.
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { widths, states, printReport } from "../../../skills/frontend-engineering/scripts/ui-report.mjs";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const observations = [];
const sample = "Notebook arrived with torn pages";
const messages = { empty: "No request yet", loading: "Sending", error: "could not send", success: "request received" };
const focus = { empty: "#reason", loading: "button", error: "#reason", success: "#feedback" };
const labels = { empty: "Request $12 refund", loading: "Sending…", error: "Retry refund request", success: "Request received" };
const args = process.argv.slice(2);
const index = args.indexOf("--screenshots");
const output = index < 0 ? null : args[index + 1];
const image = (width, state) => resolve(output, `refund-${width}-${state}.png`);

async function exercise(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, offline: true, serviceWorkers: "block" });
  page.setDefaultTimeout(3000);
  try {
    await page.setContent(html);
    await page.evaluate(() => {
      window.waitForDemo = () => new Promise(done => { window.finishDemo = done; });
    });
    const capture = async state => {
      const values = await page.evaluate(({ state, message, target, sample, label }) => {
        const node = document.querySelector(target);
        const style = getComputedStyle(node);
        const feedback = document.querySelector("#feedback");
        const input = document.querySelector("#reason");
        return {
          visible: document.querySelector("form").dataset.state === state &&
            document.querySelector("button").innerText === label &&
            feedback.innerText.includes(message) && feedback.offsetHeight > 0 &&
            getComputedStyle(feedback).visibility === "visible",
          noOverflow: document.documentElement.scrollWidth <= innerWidth,
          focusVisible: node.matches(":focus-visible") && style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0,
          inputPreserved: input.value === sample,
        };
      }, { state, message: messages[state], target: focus[state], sample, label: labels[state] });
      if (state === "empty" || state === "success") delete values.inputPreserved;
      if (output) {
        values.screenshot = image(width, state);
        const png = await page.screenshot({ fullPage: true, animations: "disabled" });
        writeFileSync(values.screenshot, png, { flag: "wx" });
      }
      observations.push({ width, state, evidence: "order-ui/check.mjs Chromium DOM and keyboard", ...values });
    };
    await page.keyboard.press("Tab");
    await capture("empty");
    await page.keyboard.type(sample);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await capture("loading");
    await page.evaluate(() => window.finishDemo());
    await capture("error");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.evaluate(() => window.finishDemo());
    await capture("success");
  } finally { await page.close(); }
}

let browser;
try {
  if (index >= 0) {
    if (!output?.trim() || output.startsWith("--")) throw Error("Missing screenshot directory");
    mkdirSync(output, { recursive: true });
    if (!lstatSync(output).isDirectory()) throw Error("Invalid screenshot directory");
    if (widths.some(w => states.some(s => existsSync(image(w, s))))) {
      console.error("Existing screenshots preserved. Choose an unused directory.");
      throw Error("Existing files");
    }
  }
  const { chromium } = createRequire(import.meta.url)("playwright");
  browser = await chromium.launch({ headless: true });
  for (const width of widths) await exercise(browser, width);
} catch {
  console.error("Incomplete browser evidence. Check local Playwright, Chromium and form interactions.");
} finally {
  await browser?.close();
}
if (process.argv.includes("--evidence")) {
  console.log(JSON.stringify(observations, null, 2));
  if (observations.length !== widths.length * states.length) process.exitCode = 2;
} else printReport(observations);
