import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";

test("leaderboard route loading returns the dedicated leaderboard skeleton", () => {
  const loadingSource = readFileSync(
    path.resolve(process.cwd(), "src/app/leaderboard/loading.tsx"),
    "utf8",
  );

  assert.match(
    loadingSource,
    /import\s+\{\s*LeaderboardPageSkeleton\s*\}\s+from\s+"@\/components\/leaderboard";/,
  );
  assert.match(
    loadingSource,
    /export\s+default\s+function\s+LeaderboardLoading\(\)[\s\S]*return\s+<LeaderboardPageSkeleton\s*\/>;[\s\S]*\}/,
  );
});

test("leaderboard page skeleton renders the full loading layout", () => {
  const markup = renderToStaticMarkup(<LeaderboardPageSkeleton />);

  assert.match(markup, /min-h-\[calc\(100vh-56px\)\]/);
  assert.match(
    markup,
    /h-\[320px\] animate-pulse border border-\[#2A2A2A\] bg-\[#050505\]/,
  );
  assert.equal(
    markup.match(/class="h-4 w-5 animate-pulse bg-\[#131313\]"/g)?.length,
    5,
  );
});
