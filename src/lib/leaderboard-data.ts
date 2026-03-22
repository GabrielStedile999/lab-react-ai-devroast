export interface LeaderboardEntry {
  href: string;
  id?: string;
  language: string;
  previewLines: string[];
  rank: number;
  rankTone?: "accent" | "muted";
  score: number;
  sourceCode: string;
}

export interface LeaderboardStatsFallback {
  averageScore: number;
  totalRoasts: number;
}

export const fallbackLeaderboardStats: LeaderboardStatsFallback = {
  averageScore: 4.2,
  totalRoasts: 2847,
};

export const leaderboardEntries: LeaderboardEntry[] = [
  {
    href: "/leaderboard",
    id: "fallback-1",
    language: "javascript",
    previewLines: [
      'eval(prompt("enter code"))',
      "document.write(response)",
      "// trust the user lol",
    ],
    rank: 1,
    rankTone: "accent",
    score: 1.2,
    sourceCode: `const input = prompt("enter code")
const result = eval(input)

document.write(result)
// trust the user lol`,
  },
  {
    href: "/leaderboard",
    id: "fallback-2",
    language: "typescript",
    previewLines: [
      "if (x == true) { return true; }",
      "else if (x == false) { return false; }",
      "else { return !false; }",
    ],
    rank: 2,
    score: 1.8,
    sourceCode: `if (x == true) {
  return true
} else if (x == false) {
  return false
} else {
  return !false
}`,
  },
  {
    href: "/leaderboard",
    id: "fallback-3",
    language: "sql",
    previewLines: [
      "SELECT * FROM users WHERE 1=1",
      "-- TODO: add authentication",
    ],
    rank: 3,
    score: 2.1,
    sourceCode: `SELECT *
FROM users
WHERE 1 = 1

-- TODO: add authentication`,
  },
  {
    href: "/leaderboard",
    id: "fallback-4",
    language: "python",
    previewLines: ["exec(user_input)", "password = '123456'", "# ship it"],
    rank: 4,
    score: 2.9,
    sourceCode: `def run_payload(user_input):
    password = "123456"
    exec(user_input)
    return password

# ship it`,
  },
];
