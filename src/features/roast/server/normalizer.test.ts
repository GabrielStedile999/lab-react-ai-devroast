import assert from "node:assert/strict";
import test from "node:test";

import { roastGenerationOutputSchema } from "@/features/roast/server/contracts";
import {
  normalizeProviderRoast,
  type RoastProviderResponse,
} from "@/features/roast/server/normalizer";

test("normalizeProviderRoast converts valid provider output into the shared roast contract", () => {
  const providerOutput: RoastProviderResponse = {
    findings: [
      {
        category: "style",
        description:
          "Switching away from var removes function-scoped surprises and makes the intent clearer.",
        severity: "warning",
        title: "modernize variable declarations",
      },
      {
        category: "praise",
        description: "The example stays small enough to improve in one pass.",
        severity: "good",
        title: "tight snippet",
      },
    ],
    improvedCode: [
      "function greet(name: string) {",
      '  const message = "hello " + name;',
      "  return message;",
      "}",
    ].join("\n"),
    score: 7.4,
    summary:
      "The snippet works, and the cleanup mainly comes from using clearer modern syntax and removing unnecessary noise.",
    verdict: "solid",
    verdictQuote: "this cleaned up faster than expected.",
  };

  const roast = normalizeProviderRoast({
    providerOutput,
    sourceCode: [
      "function greet(name: string) {",
      '  var message = "hello " + name;',
      "  return message;",
      "}",
    ].join("\n"),
  });

  const parsed = roastGenerationOutputSchema.parse(roast);

  assert.equal(parsed.score, 7.4);
  assert.equal(parsed.verdict, "solid");
  assert.equal(parsed.verdictQuote, '"this cleaned up faster than expected."');
  assert.equal(parsed.summary, providerOutput.summary);
  assert.deepEqual(parsed.findings, providerOutput.findings);
  assert.equal(parsed.improvedCode, providerOutput.improvedCode);
});

test("normalizeProviderRoast rejects invalid provider payloads", () => {
  assert.throws(() =>
    normalizeProviderRoast({
      providerOutput: {
        findings: [],
        improvedCode: "const answer = 42;",
        score: "9.1",
        summary: "Looks good.",
        verdict: "great",
        verdictQuote: "nice",
      },
      sourceCode: "const answer = 42;",
    }),
  );
});

test("normalizeProviderRoast builds diff lines from provider output and the original source code", () => {
  const sourceCode = [
    "function greet(name: string) {",
    '  var message = "hello " + name;',
    "  console.log(message);",
    "  return message;",
    "}",
  ].join("\n");

  const providerOutput: RoastProviderResponse = {
    findings: [
      {
        category: "readability",
        description:
          "The rewrite removes debugging noise and uses a stable declaration.",
        severity: "warning",
        title: "reduce debug leftovers",
      },
    ],
    improvedCode: [
      "function greet(name: string) {",
      '  const message = "hello " + name;',
      "  return message;",
      "}",
    ].join("\n"),
    score: 6.8,
    summary:
      "The revised version keeps the same behavior with fewer distractions.",
    verdict: "salvageable",
    verdictQuote: '"clean enough to stop apologizing for it."',
  };

  const roast = normalizeProviderRoast({ providerOutput, sourceCode });

  assert.deepEqual(roast.diffLines, [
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
      content: "  console.log(message);",
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: 3,
    },
    {
      content: "  return message;",
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: 4,
    },
    {
      content: "}",
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: 5,
    },
    {
      content: '  const message = "hello " + name;',
      lineType: "added",
      newLineNumber: 2,
      oldLineNumber: null,
    },
    {
      content: "  return message;",
      lineType: "added",
      newLineNumber: 3,
      oldLineNumber: null,
    },
    {
      content: "}",
      lineType: "added",
      newLineNumber: 4,
      oldLineNumber: null,
    },
  ]);
});
