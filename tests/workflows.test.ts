import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it.each(["ci", "matching-benchmark"])("keeps %s action permissions and pins explicit", (name) => {
  const workflow = readFileSync(`.github/workflows/${name}.yml`, "utf8");
  const actions = workflow.match(/uses: \S+/g) ?? [];
  expect(actions.length).toBeGreaterThan(0);
  for (const action of actions) expect(action).toMatch(/@[a-f0-9]{40}$/);
  expect(workflow.match(/persist-credentials: false/g)).toHaveLength(
    actions.filter((action) => action.includes("actions/checkout@")).length,
  );
  expect(workflow).toContain("contents: read");
  expect(workflow).not.toMatch(/\beval\s|tail .*server\.log|sed .*server\.log/);
});
