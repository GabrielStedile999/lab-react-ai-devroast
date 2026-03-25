import type { LlmProvider } from "@/db/schema";
import {
  type RoastGenerationInput,
  type RoastGenerationOutput,
  roastGenerationInputSchema,
} from "@/features/roast/server/contracts";
import { generateMockRoast } from "@/features/roast/server/mock-generator";
import { normalizeProviderRoast } from "@/features/roast/server/normalizer";
import { requestOpenAiRoast } from "@/features/roast/server/openai-provider";

interface RoastGeneratorInfo {
  model: string | null;
  provider: LlmProvider;
}

interface NormalizeProviderOutputArgs {
  providerOutput: unknown;
  sourceCode: string;
}

interface OrchestrateRoastGenerationOptions {
  fallbackInfo?: RoastGeneratorInfo;
  generateFallbackRoast?: (
    input: RoastGenerationInput,
  ) => RoastGenerationOutput | Promise<RoastGenerationOutput>;
  generateProviderOutput?: (input: RoastGenerationInput) => Promise<unknown>;
  normalizeProviderOutput?: (
    args: NormalizeProviderOutputArgs,
  ) => RoastGenerationOutput;
  providerInfo?: RoastGeneratorInfo;
}

export interface OrchestratedRoastResult {
  model: string | null;
  provider: LlmProvider;
  providerPayload: unknown;
  roast: RoastGenerationOutput;
}

export class RoastGenerationOrchestrationError extends Error {
  fallbackError: Error;
  providerError: Error;

  constructor(args: { fallbackError: Error; providerError: Error }) {
    super("Roast generation failed for both provider and fallback.");
    this.name = "RoastGenerationOrchestrationError";
    this.fallbackError = args.fallbackError;
    this.providerError = args.providerError;
  }
}

function toError(error: unknown) {
  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}

export async function orchestrateRoastGeneration(
  input: RoastGenerationInput,
  options: OrchestrateRoastGenerationOptions = {},
): Promise<OrchestratedRoastResult> {
  const parsedInput = roastGenerationInputSchema.parse(input);
  const providerInfo = options.providerInfo ?? {
    model: process.env.OPENAI_MODEL ?? null,
    provider: "openai",
  };
  const fallbackInfo = options.fallbackInfo ?? {
    model: "mock-v1",
    provider: "mock",
  };
  const generateProviderOutput =
    options.generateProviderOutput ?? requestOpenAiRoast;
  const normalizeProviderOutput =
    options.normalizeProviderOutput ?? normalizeProviderRoast;
  const generateFallbackRoast =
    options.generateFallbackRoast ?? generateMockRoast;

  try {
    const providerPayload = await generateProviderOutput(parsedInput);

    return {
      model: providerInfo.model,
      provider: providerInfo.provider,
      providerPayload,
      roast: normalizeProviderOutput({
        providerOutput: providerPayload,
        sourceCode: parsedInput.sourceCode,
      }),
    };
  } catch (providerError) {
    const normalizedProviderError = toError(providerError);

    try {
      return {
        model: fallbackInfo.model,
        provider: fallbackInfo.provider,
        providerPayload: {
          fallbackReason: normalizedProviderError.message,
        },
        roast: await generateFallbackRoast(parsedInput),
      };
    } catch (fallbackError) {
      throw new RoastGenerationOrchestrationError({
        fallbackError: toError(fallbackError),
        providerError: normalizedProviderError,
      });
    }
  }
}
