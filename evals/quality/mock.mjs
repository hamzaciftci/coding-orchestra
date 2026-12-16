// Offline protocol simulator. Exercise result parsing without running either agent.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tasks } from "./tasks.mjs";

const [agent, ...args] = process.argv.slice(2);
if (args[0] === "--version") {
  console.log(`mock-${agent} 1.2.3`);
  process.exit(0);
}
const emit = event => console.log(JSON.stringify(event));
const model = args[args.indexOf("--model") + 1];
const prompt = fs.readFileSync(0, "utf8");
const task = tasks.find(t => prompt.includes(t.prompt.en) || prompt.includes(t.prompt.tr));
assert.ok(task);
assert.ok(!process.env.CODEX_API_KEY && !process.env.ANTHROPIC_API_KEY);
assert.deepEqual(fs.readdirSync(process.cwd()), []);
assert.equal(fs.realpathSync(path.dirname(process.cwd())), fs.realpathSync(process.env.HOME));
assert.ok(!prompt.includes(JSON.stringify(task.expected)));
const text = JSON.stringify(model === "mock-invalid" ? {} : model === "mock-wrong" ? task.negative : task.positive);
const usage = model === "mock-no-usage" ? null : { input_tokens: 101, output_tokens: 20 };
if (agent === "claude") {
  assert.ok(args.includes("--strict-mcp-config"));
  assert.ok(args.includes("--no-session-persistence"));
  if (args.includes("--plugin-dir")) {
    const plugin = args[args.indexOf("--plugin-dir") + 1];
    const manifest = JSON.parse(fs.readFileSync(path.join(plugin, ".claude-plugin/plugin.json"), "utf8"));
    const skill = `${manifest.name}:${task.skill}`;
    assert.ok(prompt.includes(skill));
    assert.ok(fs.existsSync(path.join(plugin, "skills", task.skill, "SKILL.md")));
    emit({ type: "assistant", message: { content: [{ id: "call", type: "tool_use", name: "Skill", input: { skill } }] } });
    if (model !== "mock-no-plugin") emit({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "call" }] } });
  } else assert.ok(!prompt.includes("Skill tool"));
  emit({ type: "result", subtype: "success", is_error: false, result: text, usage });
} else {
  assert.ok(args.includes("--ephemeral") && args.includes("read-only"));
  if (model === "mock-unexpected-tool") emit({ type: "item.completed", item: { type: "command_execution" } });
  emit({ type: "item.completed", item: { type: "agent_message", text } });
  emit({ type: "turn.completed", usage });
}
