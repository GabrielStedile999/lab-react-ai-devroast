import "dotenv/config";

import { eq } from "drizzle-orm";

import { invariantDb, sqlClient } from "./client";
import {
  roastDiffLines,
  roastFindings,
  roastReports,
  roastSubmissions,
} from "./schema";

const leaderboardSeedEntries = [
  {
    publicId: "sub_eval_prompt",
    shareSlug: "eval-prompt-catastrophe",
    sourceCode:
      'eval(prompt("enter code"))\ndocument.write(response)\n// trust the user lol',
    language: "javascript",
    score: "1.2",
    shortHeadline: "direct execution of untrusted input",
    summary:
      "This snippet invites arbitrary code execution, unsafe DOM writes, and zero boundaries between user input and browser execution.",
    verdict: "needs_serious_help",
  },
  {
    publicId: "sub_boolean_pyramid",
    shareSlug: "boolean-pyramid-of-doom",
    sourceCode:
      "if (x == true) { return true; }\nelse if (x == false) { return false; }\nelse { return !false; }",
    language: "typescript",
    score: "1.8",
    shortHeadline: "branch explosion for a boolean",
    summary:
      "The logic repeats itself, relies on loose equality, and turns a simple boolean return into an unreadable branch ladder.",
    verdict: "rough",
  },
  {
    publicId: "sub_sql_everything",
    shareSlug: "select-star-auth-later",
    sourceCode: "SELECT * FROM users WHERE 1=1\n-- TODO: add authentication",
    language: "sql",
    score: "2.1",
    shortHeadline: "query first, security later",
    summary:
      "The query is intentionally broad, has no access control story, and reads like a future incident report waiting to happen.",
    verdict: "rough",
  },
  {
    publicId: "sub_python_password",
    shareSlug: "python-hardcoded-password",
    sourceCode: "exec(user_input)\npassword = '123456'\n# ship it",
    language: "python",
    score: "2.9",
    shortHeadline: "hardcoded secrets with runtime execution",
    summary:
      "Runtime code execution plus a plain text password is enough to earn a public spot on the wall of shame.",
    verdict: "rough",
  },
] as const;

const detailedRoast = {
  publicId: "sub_calculate_total",
  shareSlug: "calculate-total-power-outage",
  sourceCode: `function calculateTotal(items) {
  var total = 0;

  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }

  return total;
}`,
  language: "javascript",
  shortHeadline: "this code looks like it was written during a power outage",
  summary:
    "The function works, but it leans on outdated patterns, imperative looping, and low-signal syntax that makes the intent noisier than it needs to be.",
  verdict: "needs_serious_help",
  score: "3.5",
  findings: [
    {
      category: "style",
      severity: "critical",
      title: "using var instead of const/let",
      description:
        "var is function-scoped and leads to hoisting bugs. use const by default, let when reassignment is needed.",
      orderIndex: 0,
      startLine: 2,
      endLine: 2,
      startColumn: 3,
      endColumn: 5,
    },
    {
      category: "maintainability",
      severity: "warning",
      title: "imperative loop pattern",
      description:
        "for loops are verbose and error-prone. use .reduce() or .map() for cleaner, functional transformations.",
      orderIndex: 1,
      startLine: 4,
      endLine: 6,
      startColumn: 3,
      endColumn: 4,
    },
    {
      category: "praise",
      severity: "good",
      title: "clear naming conventions",
      description:
        "calculateTotal and items are descriptive, self-documenting names that communicate intent without comments.",
      orderIndex: 2,
      startLine: 1,
      endLine: 1,
      startColumn: 10,
      endColumn: 24,
    },
    {
      category: "architecture",
      severity: "good",
      title: "single responsibility",
      description:
        "the function does one thing well - calculates a total. no side effects, no mixed concerns, no hidden complexity.",
      orderIndex: 3,
    },
  ],
  diffLines: [
    {
      content: "function calculateTotal(items) {",
      lineType: "context",
      oldLineNumber: 1,
      newLineNumber: 1,
      orderIndex: 0,
    },
    {
      content: "  var total = 0;",
      lineType: "removed",
      oldLineNumber: 2,
      newLineNumber: null,
      orderIndex: 1,
    },
    {
      content: "  for (var i = 0; i < items.length; i++) {",
      lineType: "removed",
      oldLineNumber: 4,
      newLineNumber: null,
      orderIndex: 2,
    },
    {
      content: "    total = total + items[i].price;",
      lineType: "removed",
      oldLineNumber: 5,
      newLineNumber: null,
      orderIndex: 3,
    },
    {
      content: "  }",
      lineType: "removed",
      oldLineNumber: 6,
      newLineNumber: null,
      orderIndex: 4,
    },
    {
      content: "  return total;",
      lineType: "removed",
      oldLineNumber: 8,
      newLineNumber: null,
      orderIndex: 5,
    },
    {
      content: "  return items.reduce((sum, item) => sum + item.price, 0);",
      lineType: "added",
      oldLineNumber: null,
      newLineNumber: 2,
      orderIndex: 6,
    },
    {
      content: "}",
      lineType: "context",
      oldLineNumber: 9,
      newLineNumber: 3,
      orderIndex: 7,
    },
  ],
} as const;

function countLines(value: string) {
  return value.split("\n").length;
}

function makeSourceHash(value: string) {
  return Buffer.from(value).toString("base64url").slice(0, 64);
}

async function seedLeaderboard() {
  const db = invariantDb();

  for (const entry of leaderboardSeedEntries) {
    const [submission] = await db
      .insert(roastSubmissions)
      .values({
        authorName: "devroast demo",
        charCount: entry.sourceCode.length,
        inputMethod: "paste",
        language: entry.language,
        lineCount: countLines(entry.sourceCode),
        mode: "full_roast",
        publicId: entry.publicId,
        sessionId: "seed-session",
        sourceCode: entry.sourceCode,
        sourceHash: makeSourceHash(entry.sourceCode),
        visibility: "public",
      })
      .onConflictDoNothing({ target: roastSubmissions.publicId })
      .returning({ id: roastSubmissions.id });

    const submissionId = submission
      ? submission.id
      : (
          await db
            .select({ id: roastSubmissions.id })
            .from(roastSubmissions)
            .where(eq(roastSubmissions.publicId, entry.publicId))
            .limit(1)
        )[0]?.id;

    if (!submissionId) {
      continue;
    }

    await db
      .insert(roastReports)
      .values({
        completedAt: new Date(),
        model: "mock-v1",
        provider: "mock",
        publishedAt: new Date(),
        score: entry.score,
        shareSlug: entry.shareSlug,
        shortHeadline: entry.shortHeadline,
        startedAt: new Date(),
        status: "completed",
        submissionId,
        summary: entry.summary,
        verdict: entry.verdict,
      })
      .onConflictDoNothing({ target: roastReports.shareSlug });
  }
}

async function seedDetailedRoast() {
  const db = invariantDb();

  const [submission] = await db
    .insert(roastSubmissions)
    .values({
      authorName: "devroast demo",
      charCount: detailedRoast.sourceCode.length,
      inputMethod: "paste",
      language: detailedRoast.language,
      lineCount: countLines(detailedRoast.sourceCode),
      mode: "full_roast",
      publicId: detailedRoast.publicId,
      sessionId: "seed-session",
      sourceCode: detailedRoast.sourceCode,
      sourceHash: makeSourceHash(detailedRoast.sourceCode),
      visibility: "public",
    })
    .onConflictDoNothing({ target: roastSubmissions.publicId })
    .returning({ id: roastSubmissions.id });

  const submissionId = submission
    ? submission.id
    : (
        await db
          .select({ id: roastSubmissions.id })
          .from(roastSubmissions)
          .where(eq(roastSubmissions.publicId, detailedRoast.publicId))
          .limit(1)
      )[0]?.id;

  if (!submissionId) {
    return;
  }

  const [report] = await db
    .insert(roastReports)
    .values({
      completedAt: new Date(),
      improvedCode:
        "function calculateTotal(items) {\n  return items.reduce((sum, item) => sum + item.price, 0);\n}",
      model: "mock-v1",
      provider: "mock",
      providerPayload: {
        source: "seed",
      },
      publishedAt: new Date(),
      score: detailedRoast.score,
      shareSlug: detailedRoast.shareSlug,
      shortHeadline: detailedRoast.shortHeadline,
      startedAt: new Date(),
      status: "completed",
      submissionId,
      summary: detailedRoast.summary,
      verdict: detailedRoast.verdict,
    })
    .onConflictDoNothing({ target: roastReports.shareSlug })
    .returning({ id: roastReports.id });

  const reportId = report
    ? report.id
    : (
        await db
          .select({ id: roastReports.id })
          .from(roastReports)
          .where(eq(roastReports.shareSlug, detailedRoast.shareSlug))
          .limit(1)
      )[0]?.id;

  if (!reportId) {
    return;
  }

  for (const finding of detailedRoast.findings) {
    await db
      .insert(roastFindings)
      .values({
        ...finding,
        reportId,
      })
      .onConflictDoNothing({
        target: [roastFindings.reportId, roastFindings.orderIndex],
      });
  }

  for (const diffLine of detailedRoast.diffLines) {
    await db
      .insert(roastDiffLines)
      .values({
        ...diffLine,
        reportId,
      })
      .onConflictDoNothing({
        target: [roastDiffLines.reportId, roastDiffLines.orderIndex],
      });
  }
}

async function main() {
  invariantDb();

  await seedLeaderboard();
  await seedDetailedRoast();
}

main()
  .then(async () => {
    await sqlClient?.end();
  })
  .catch(async (error) => {
    console.error(error);
    await sqlClient?.end();
    process.exit(1);
  });
