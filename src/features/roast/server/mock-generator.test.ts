import assert from "node:assert/strict";
import test from "node:test";

import {
  resolveStoredVerdictQuote,
  roastGenerationOutputSchema,
} from "@/features/roast/server/contracts";
import { generateMockRoast } from "@/features/roast/server/mock-generator";

const typescriptInput = {
  language: "typescript",
  mode: "full_roast",
  sourceCode: [
    "function greet(name: string) {",
    '  var message = "hello " + name;',
    "  console.log(message);",
    "  return message;",
    "}",
  ].join("\n"),
} as const;

test("generateMockRoast is deterministic and preserves quote and summary contracts", () => {
  const roast = generateMockRoast(typescriptInput);
  const repeatedRoast = generateMockRoast(typescriptInput);
  const parsed = roastGenerationOutputSchema.parse(roast);

  assert.deepEqual(repeatedRoast, roast);
  assert.equal(parsed.score, 4.2);
  assert.equal(parsed.verdict, "rough");
  assert.equal(
    parsed.verdictQuote,
    '"there is a decent idea in here, buried under some extremely confident choices."',
  );
  assert.equal(
    parsed.summary,
    "The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices.",
  );
  assert.notEqual(parsed.verdictQuote, parsed.summary);
  assert.equal(
    parsed.improvedCode,
    [
      "function greet(name: string) {",
      '  const message = "hello " + name;',
      "  console.log(message);",
      "  return message;",
      "}",
    ].join("\n"),
  );
  assert.deepEqual(
    parsed.findings.map((finding) => finding.title),
    [
      "legacy variable declarations",
      "debug traces left in the code",
      "small surface area",
    ],
  );
  assert.deepEqual(parsed.diffLines, [
    {
      content: "function greet(name: string) {",
      lineType: "context",
      newLineNumber: 1,
      oldLineNumber: 1,
    },
    {
      content: '  var message = "hello " + name;',
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: 2,
    },
    {
      content: '  const message = "hello " + name;',
      lineType: "added",
      newLineNumber: 2,
      oldLineNumber: null,
    },
    {
      content: "  console.log(message);",
      lineType: "context",
      newLineNumber: 3,
      oldLineNumber: 3,
    },
    {
      content: "  return message;",
      lineType: "context",
      newLineNumber: 4,
      oldLineNumber: 4,
    },
    {
      content: "}",
      lineType: "context",
      newLineNumber: 5,
      oldLineNumber: 5,
    },
  ]);
});

test("generateMockRoast keeps non-JS fallbacks language-honest", () => {
  const sourceCode = [
    "def greet(name):",
    '    message = "hello " + name',
    "    print(message)",
    "    return message",
  ].join("\n");

  const roast = generateMockRoast({
    language: "python",
    mode: "honest",
    sourceCode,
  });

  const parsed = roastGenerationOutputSchema.parse(roast);

  assert.equal(parsed.improvedCode, sourceCode);
  assert.deepEqual(
    parsed.findings.map((finding) => finding.title),
    ["prototype-level structure", "small surface area"],
  );
});

test("generateMockRoast does not force the first line to context when fallback changes it", () => {
  const roast = generateMockRoast({
    language: "python",
    mode: "honest",
    sourceCode: ["SELECT  1  ", "FROM dual"].join("\n"),
  });

  const parsed = roastGenerationOutputSchema.parse(roast);

  assert.equal(parsed.improvedCode, ["SELECT  1", "FROM dual"].join("\n"));
  assert.deepEqual(parsed.diffLines, [
    {
      content: "SELECT  1  ",
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: 1,
    },
    {
      content: "SELECT  1",
      lineType: "added",
      newLineNumber: 1,
      oldLineNumber: null,
    },
    {
      content: "FROM dual",
      lineType: "context",
      newLineNumber: 2,
      oldLineNumber: 2,
    },
  ]);
});

test("resolveStoredVerdictQuote prefers the stored headline and preserves quote formatting", () => {
  assert.equal(
    resolveStoredVerdictQuote(
      "there is a decent idea in here, buried under some extremely confident choices.",
      "The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices.",
    ),
    '"there is a decent idea in here, buried under some extremely confident choices."',
  );

  assert.equal(
    resolveStoredVerdictQuote(
      null,
      "The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices.",
    ),
    '"The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices."',
  );

  assert.equal(
    resolveStoredVerdictQuote('"already quoted"', null),
    '"already quoted"',
  );
});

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
