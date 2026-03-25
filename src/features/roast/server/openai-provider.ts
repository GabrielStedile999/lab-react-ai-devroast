import {
  type RoastGenerationInput,
  roastGenerationInputSchema,
} from "@/features/roast/server/contracts";

const OPENAI_BASE_URL =
  process.env.OPENAI_BASE_URL?.replace(/\/$/, "") ??
  "https://api.openai.com/v1";

function getOpenAiConfig() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  if (!model) {
    throw new Error("OPENAI_MODEL is not configured.");
  }

  return { apiKey, model };
}

function buildOpenAiPrompt(input: RoastGenerationInput) {
  return [
    "Return only valid JSON with this exact shape:",
    '{"summary":"string","verdictQuote":"string","verdict":"needs_serious_help|rough|salvageable|solid|surprisingly_clean","score":0,"findings":[{"title":"string","description":"string","category":"architecture|maintainability|performance|praise|readability|style","severity":"critical|good|warning"}],"improvedCode":"string"}',
    `mode: ${input.mode}`,
    `language: ${input.language}`,
    "sourceCode:",
    input.sourceCode,
  ].join("\n\n");
}

type OpenAiChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

export const isOpenAiConfigured = Boolean(
  process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL,
);

export async function requestOpenAiRoast(input: RoastGenerationInput) {
  const parsedInput = roastGenerationInputSchema.parse(input);
  const { apiKey, model } = getOpenAiConfig();

  const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      response_format: {
        type: "json_object",
      },
      temperature: parsedInput.mode === "full_roast" ? 0.9 : 0.6,
      messages: [
        {
          role: "system",
          content:
            "You are a senior code reviewer. Reply with strict JSON only, no markdown fences, no prose outside the JSON object.",
        },
        {
          role: "user",
          content: buildOpenAiPrompt(parsedInput),
        },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as OpenAiChatCompletionResponse;
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI response did not include message content.");
  }

  return JSON.parse(content) as unknown;
}
