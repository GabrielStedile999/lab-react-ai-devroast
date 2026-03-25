import assert from "node:assert/strict";
import test from "node:test";

import { roastGenerationOutputSchema } from "@/features/roast/server/contracts";
import { generateMockRoast } from "@/features/roast/server/mock-generator";

test("generateMockRoast returns a complete fallback payload", () => {
  const roast = generateMockRoast({
    language: "typescript",
    mode: "full_roast",
    sourceCode: [
      "function greet(name: string) {",
      '  var message = "hello " + name;',
      "  console.log(message);",
      "  return message;",
      "}",
    ].join("\n"),
  });

  const parsed = roastGenerationOutputSchema.parse(roast);

  assert.equal(typeof parsed.score, "number");
  assert.equal(typeof parsed.verdict, "string");
  assert.equal(typeof parsed.summary, "string");
  assert.equal(typeof parsed.improvedCode, "string");
  assert.ok(parsed.findings.length > 0);
  assert.ok(parsed.diffLines.length > 0);
  assert.match(parsed.improvedCode, /const message/);
  assert.ok(
    parsed.findings.every(
      (finding) =>
        Boolean(finding.category) &&
        Boolean(finding.description) &&
        Boolean(finding.severity) &&
        Boolean(finding.title),
    ),
  );
  assert.ok(
    parsed.diffLines.every(
      (line) =>
        typeof line.content === "string" &&
        ["added", "context", "removed"].includes(line.lineType),
    ),
  );
});
