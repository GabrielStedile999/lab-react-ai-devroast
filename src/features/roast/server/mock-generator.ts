import {
  type RoastDiffLine,
  type RoastFinding,
  type RoastGenerationInput,
  roastGenerationInputSchema,
  roastGenerationOutputSchema,
} from "@/features/roast/server/contracts";

function buildImprovedCode(sourceCode: string) {
  const constified = sourceCode.replaceAll(/\bvar\b/g, "const");

  if (constified !== sourceCode) {
    return constified;
  }

  return sourceCode
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}

function buildMockFindings(
  sourceCode: string,
  mode: RoastGenerationInput["mode"],
) {
  const findings: RoastFinding[] = [];

  if (/\bvar\b/.test(sourceCode)) {
    findings.push({
      category: "style",
      description:
        "`var` drags function scope and hoisting baggage into code that would be clearer with `const` or `let`.",
      severity: "critical",
      title: "legacy variable declarations",
    });
  }

  if (/console\.log|print\(/.test(sourceCode)) {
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

  if (sourceLines[0]) {
    lines.push({
      content: sourceLines[0],
      lineType: "context",
      newLineNumber: 1,
      oldLineNumber: 1,
    });
  }

  sourceLines.slice(1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: index + 2,
    });
  });

  improvedLines.slice(1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "added",
      newLineNumber: index + 2,
      oldLineNumber: null,
    });
  });

  return lines;
}

function calculateMockScore(sourceCode: string) {
  let score = 5.8;

  if (/\bvar\b/.test(sourceCode)) score -= 1.2;
  if (/eval\(|exec\(|document\.write/.test(sourceCode)) score -= 2.4;
  if (/==[^=]/.test(sourceCode)) score -= 0.8;
  if (sourceCode.length < 120) score -= 0.4;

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
  const improvedCode = buildImprovedCode(parsedInput.sourceCode);
  const score = calculateMockScore(parsedInput.sourceCode);
  const verdict = resolveVerdict(score);

  return roastGenerationOutputSchema.parse({
    diffLines: buildMockDiffLines(parsedInput.sourceCode, improvedCode),
    findings: buildMockFindings(parsedInput.sourceCode, parsedInput.mode),
    improvedCode,
    score,
    summary: buildSummary(score, parsedInput.mode),
    verdict,
    verdictQuote: buildVerdictQuote(score, parsedInput.mode),
  });
}

export { roastGenerationOutputSchema };
