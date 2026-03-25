import assert from "node:assert/strict";
import test from "node:test";

import {
  orchestrateRoastGeneration,
  RoastGenerationOrchestrationError,
} from "./orchestrator";

const roastInput = {
  language: "typescript",
  mode: "full_roast",
  sourceCode: [
    "function greet(name: string) {",
    '  var message = "hello " + name;',
    "  return message;",
    "}",
  ].join("\n"),
} as const;

const providerRoast = {
  diffLines: [
    {
      content: "function greet(name: string) {",
      lineType: "context",
      newLineNumber: 1,
      oldLineNumber: 1,
    },
  ],
  findings: [
    {
      category: "style",
      description: "Use const instead of var.",
      severity: "warning",
      title: "modern declarations",
    },
  ],
  improvedCode: [
    "function greet(name: string) {",
    '  const message = "hello " + name;',
    "  return message;",
    "}",
  ].join("\n"),
  score: 7.6,
  summary: "This version is much easier to defend in code review.",
  verdict: "solid",
  verdictQuote:
    '"that cleanup did more work than the original implementation."',
} as const;

test("orchestrateRoastGeneration returns the normalized provider roast when the provider succeeds", async () => {
  let fallbackCalls = 0;
  const rawProviderPayload = { message: "provider" };

  const result = await orchestrateRoastGeneration(roastInput, {
    fallbackInfo: { model: "mock-v1", provider: "mock" },
    generateFallbackRoast: () => {
      fallbackCalls += 1;

      return providerRoast;
    },
    generateProviderOutput: async () => rawProviderPayload,
    normalizeProviderOutput: ({ providerOutput, sourceCode }) => {
      assert.equal(providerOutput, rawProviderPayload);
      assert.equal(sourceCode, roastInput.sourceCode);

      return providerRoast;
    },
    providerInfo: { model: "gpt-4.1-mini", provider: "openai" },
  });

  assert.equal(fallbackCalls, 0);
  assert.equal(result.model, "gpt-4.1-mini");
  assert.equal(result.provider, "openai");
  assert.equal(result.providerPayload, rawProviderPayload);
  assert.equal(result.roast, providerRoast);
});

test("orchestrateRoastGeneration falls back to the deterministic mock when the provider throws", async () => {
  const providerError = new Error("OPENAI_API_KEY is not configured.");
  let fallbackCalls = 0;

  const result = await orchestrateRoastGeneration(roastInput, {
    fallbackInfo: { model: "mock-v1", provider: "mock" },
    generateFallbackRoast: (input) => {
      fallbackCalls += 1;
      assert.equal(input.mode, "full_roast");

      return providerRoast;
    },
    generateProviderOutput: async () => {
      throw providerError;
    },
    normalizeProviderOutput: () => providerRoast,
    providerInfo: { model: "gpt-4.1-mini", provider: "openai" },
  });

  assert.equal(fallbackCalls, 1);
  assert.equal(result.model, "mock-v1");
  assert.equal(result.provider, "mock");
  assert.deepEqual(result.providerPayload, {
    fallbackReason: providerError.message,
  });
  assert.equal(result.roast, providerRoast);
});

test("orchestrateRoastGeneration falls back when the provider payload is unusable", async () => {
  let fallbackCalls = 0;

  const result = await orchestrateRoastGeneration(roastInput, {
    fallbackInfo: { model: "mock-v1", provider: "mock" },
    generateFallbackRoast: () => {
      fallbackCalls += 1;

      return providerRoast;
    },
    generateProviderOutput: async () => ({ broken: true }),
    normalizeProviderOutput: () => {
      throw new Error("Provider payload did not match the roast contract.");
    },
    providerInfo: { model: "gpt-4.1-mini", provider: "openai" },
  });

  assert.equal(fallbackCalls, 1);
  assert.equal(result.provider, "mock");
  assert.deepEqual(result.providerPayload, {
    fallbackReason: "Provider payload did not match the roast contract.",
  });
});

test("orchestrateRoastGeneration throws a typed error when both provider and fallback fail", async () => {
  const providerError = new Error("Provider timed out.");
  const fallbackError = new Error("Mock generation exploded.");

  await assert.rejects(
    () =>
      orchestrateRoastGeneration(roastInput, {
        fallbackInfo: { model: "mock-v1", provider: "mock" },
        generateFallbackRoast: () => {
          throw fallbackError;
        },
        generateProviderOutput: async () => {
          throw providerError;
        },
        normalizeProviderOutput: () => providerRoast,
        providerInfo: { model: "gpt-4.1-mini", provider: "openai" },
      }),
    (error) => {
      assert.ok(error instanceof RoastGenerationOrchestrationError);
      assert.equal(
        error.message,
        "Roast generation failed for both provider and fallback.",
      );
      assert.equal(error.providerError, providerError);
      assert.equal(error.fallbackError, fallbackError);

      return true;
    },
  );
});
