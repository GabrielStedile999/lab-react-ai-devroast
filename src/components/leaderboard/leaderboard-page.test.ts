import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
const workspaceRoot = path.resolve(currentDir, "../../..");

function readWorkspaceFile(relativePath: string) {
  const absolutePath = path.join(workspaceRoot, relativePath);

  assert.ok(
    existsSync(absolutePath),
    `Expected file to exist: ${relativePath}`,
  );

  return readFileSync(absolutePath, "utf8");
}

function expectIncludes(source: string, snippet: string, label: string) {
  assert.ok(
    source.includes(snippet),
    `Expected ${label} to include: ${snippet}`,
  );
}

const routeSource = readWorkspaceFile("src/app/leaderboard/page.tsx");

expectIncludes(
  routeSource,
  'import { LeaderboardPage } from "@/components/leaderboard";',
  "leaderboard route",
);
expectIncludes(routeSource, "return <LeaderboardPage />;", "leaderboard route");
assert.ok(
  !routeSource.includes("caller.leaderboard.getPageData"),
  "Expected leaderboard route to stay thin and avoid direct data calls",
);

const pageSource = readWorkspaceFile(
  "src/components/leaderboard/leaderboard-page.tsx",
);

expectIncludes(
  pageSource,
  'import { Suspense } from "react";',
  "LeaderboardPage",
);
expectIncludes(
  pageSource,
  'import { HydrateClient, prefetch, trpc } from "@/trpc/server";',
  "LeaderboardPage",
);
expectIncludes(
  pageSource,
  "prefetch(trpc.leaderboard.getPageData.queryOptions());",
  "LeaderboardPage",
);
expectIncludes(pageSource, "<HydrateClient>", "LeaderboardPage");
expectIncludes(
  pageSource,
  "<Suspense fallback={<LeaderboardPageSkeleton />}>",
  "LeaderboardPage",
);
expectIncludes(pageSource, "<LeaderboardPageContent />", "LeaderboardPage");

const contentSource = readWorkspaceFile(
  "src/components/leaderboard/leaderboard-page-content.tsx",
);

expectIncludes(
  contentSource,
  '"use client";',
  "LeaderboardPageContent placeholder",
);
expectIncludes(
  contentSource,
  "export function LeaderboardPageContent()",
  "LeaderboardPageContent placeholder",
);
expectIncludes(
  contentSource,
  "return null;",
  "LeaderboardPageContent placeholder",
);

const skeletonSource = readWorkspaceFile(
  "src/components/leaderboard/leaderboard-page-skeleton.tsx",
);

expectIncludes(
  skeletonSource,
  "export function LeaderboardPageSkeleton()",
  "LeaderboardPageSkeleton placeholder",
);
expectIncludes(
  skeletonSource,
  "return null;",
  "LeaderboardPageSkeleton placeholder",
);

const indexSource = readWorkspaceFile("src/components/leaderboard/index.ts");

expectIncludes(
  indexSource,
  'export { LeaderboardPage } from "./leaderboard-page";',
  "leaderboard index",
);
expectIncludes(
  indexSource,
  'export { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";',
  "leaderboard index",
);
