import {
  type RoastDiffLine,
  type RoastFinding,
  type RoastGenerationInput,
  roastGenerationInputSchema,
  roastGenerationOutputSchema,
} from "@/features/roast/server/contracts";

function isJavaScriptLikeLanguage(language: RoastGenerationInput["language"]) {
  return ["javascript", "typescript", "jsx", "tsx"].includes(language);
}

function buildImprovedCode(input: RoastGenerationInput) {
  if (!isJavaScriptLikeLanguage(input.language)) {
    return input.sourceCode
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n");
  }

  const constified = input.sourceCode.replaceAll(/\bvar\b/g, "const");

  if (constified !== input.sourceCode) {
    return constified;
  }

  return input.sourceCode
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}

function buildMockFindings(
  input: RoastGenerationInput,
  mode: RoastGenerationInput["mode"],
) {
  const findings: RoastFinding[] = [];
  const isJavaScriptLike = isJavaScriptLikeLanguage(input.language);

  if (isJavaScriptLike && /\bvar\b/.test(input.sourceCode)) {
    findings.push({
      category: "style",
      description:
        "`var` drags function scope and hoisting baggage into code that would be clearer with `const` or `let`.",
      severity: "critical",
      title: "legacy variable declarations",
    });
  }

  if (isJavaScriptLike && /console\.log/.test(input.sourceCode)) {
    findings.push({
      category: "readability",
      description:
        "Debug output is still mixed into the submitted snippet, which usually means unfinished intent or noisy runtime behavior.",
      severity: "warning",
      title: "debug traces left in the code",
    });
  }

  findings.push({
    category: "praise",
    description:
      mode === "full_roast"
        ? "At least the snippet is small enough to roast quickly. Concision is doing real damage control here."
        : "The snippet stays focused on one job, which makes it easy to evaluate and easier to improve.",
    severity: "good",
    title: "small surface area",
  });

  if (findings.length === 1) {
    findings.unshift({
      category: "maintainability",
      description:
        "The snippet works as a demo, but it still reads like a first pass rather than code prepared for repeated use.",
      severity: "warning",
      title: "prototype-level structure",
    });
  }

  return findings.slice(0, 4);
}

function buildMockDiffLines(sourceCode: string, improvedCode: string) {
  const sourceLines = sourceCode.split("\n");
  const improvedLines = improvedCode.split("\n");
  const lines: RoastDiffLine[] = [];
  let startIndex = 0;
  let sourceEndIndex = sourceLines.length - 1;
  let improvedEndIndex = improvedLines.length - 1;

  while (
    startIndex <= sourceEndIndex &&
    startIndex <= improvedEndIndex &&
    sourceLines[startIndex] === improvedLines[startIndex]
  ) {
    lines.push({
      content: sourceLines[startIndex],
      lineType: "context",
      newLineNumber: startIndex + 1,
      oldLineNumber: startIndex + 1,
    });

    startIndex += 1;
  }

  while (
    sourceEndIndex >= startIndex &&
    improvedEndIndex >= startIndex &&
    sourceLines[sourceEndIndex] === improvedLines[improvedEndIndex]
  ) {
    sourceEndIndex -= 1;
    improvedEndIndex -= 1;
  }

  sourceLines.slice(startIndex, sourceEndIndex + 1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: startIndex + index + 1,
    });
  });

  improvedLines
    .slice(startIndex, improvedEndIndex + 1)
    .forEach((line, index) => {
      lines.push({
        content: line,
        lineType: "added",
        newLineNumber: startIndex + index + 1,
        oldLineNumber: null,
      });
    });

  sourceLines.slice(sourceEndIndex + 1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "context",
      newLineNumber: sourceEndIndex + index + 2,
      oldLineNumber: sourceEndIndex + index + 2,
    });
  });

  return lines;
}

function calculateMockScore(input: RoastGenerationInput) {
  let score = 5.8;
  const isJavaScriptLike = isJavaScriptLikeLanguage(input.language);

  if (isJavaScriptLike && /\bvar\b/.test(input.sourceCode)) score -= 1.2;
  if (isJavaScriptLike && /eval\(|document\.write/.test(input.sourceCode)) {
    score -= 2.4;
  }
  if (isJavaScriptLike && /==[^=]/.test(input.sourceCode)) score -= 0.8;
  if (input.sourceCode.length < 120) score -= 0.4;

  return Math.max(1, Math.min(9.8, Number(score.toFixed(1))));
}

function resolveVerdict(score: number) {
  if (score <= 3) return "needs_serious_help" as const;
  if (score <= 4.5) return "rough" as const;
  if (score <= 6.5) return "salvageable" as const;
  if (score <= 8.5) return "solid" as const;
  return "surprisingly_clean" as const;
}

function buildVerdictQuote(score: number, mode: RoastGenerationInput["mode"]) {
  if (mode === "full_roast") {
    if (score <= 3) {
      return '"this code walks into production like it owns the outage report."';
    }

    return '"there is a decent idea in here, buried under some extremely confident choices."';
  }

  if (score <= 3) {
    return '"the result works, but the implementation is carrying avoidable risk and noise."';
  }

  return '"this is fixable with a tighter pass on clarity, modern syntax, and consistency."';
}

function buildSummary(score: number, mode: RoastGenerationInput["mode"]) {
  if (mode === "full_roast") {
    return score <= 3
      ? "The snippet gets the job done with the emotional stability of a live grenade. It needs safer defaults, cleaner structure, and fewer trust falls with runtime behavior."
      : "The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices.";
  }

  return score <= 3
    ? "The snippet has a workable core, but it needs safer and clearer implementation choices before it is ready for repeated use."
    : "The snippet is serviceable, but a refactor toward clearer structure and modern language features would improve it quickly.";
}

export function generateMockRoast(input: RoastGenerationInput) {
  const parsedInput = roastGenerationInputSchema.parse(input);
  const improvedCode = buildImprovedCode(parsedInput);
  const score = calculateMockScore(parsedInput);
  const verdict = resolveVerdict(score);

  return roastGenerationOutputSchema.parse({
    diffLines: buildMockDiffLines(parsedInput.sourceCode, improvedCode),
    findings: buildMockFindings(parsedInput, parsedInput.mode),
    improvedCode,
    score,
    summary: buildSummary(score, parsedInput.mode),
    verdict,
    verdictQuote: buildVerdictQuote(score, parsedInput.mode),
  });
}

export { roastGenerationOutputSchema };
