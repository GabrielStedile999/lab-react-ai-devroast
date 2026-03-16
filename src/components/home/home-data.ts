export interface LeaderboardEntry {
  href: string;
  language: string;
  previewLines: string[];
  rank: number;
  rankTone?: "accent" | "muted";
  score: number;
}

export const homeCodeSample = `function calculateTotal(items) {
  var total = 0;

  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }

  if (total > 100) {
    console.log("discount applied");
    total = total * 0.9;
  }

  // TODO: handle tax calculation
  // TODO: handle currency conversion

  return total;
}`;

export const homeStats = {
  averageScore: "4.2/10",
  subtitle:
    "// drop your code below and we'll rate it - brutally honest or full roast mode",
  totalRoasts: "2,847 codes roasted",
  toggleHint: "// maximum sarcasm enabled",
};

export const leaderboardEntries: LeaderboardEntry[] = [
  {
    href: "/leaderboard",
    language: "javascript",
    previewLines: [
      'eval(prompt("enter code"))',
      "document.write(response)",
      "// trust the user lol",
    ],
    rank: 1,
    rankTone: "accent" as const,
    score: 1.2,
  },
  {
    href: "/leaderboard",
    language: "typescript",
    previewLines: [
      "if (x == true) { return true; }",
      "else if (x == false) { return false; }",
      "else { return !false; }",
    ],
    rank: 2,
    score: 1.8,
  },
  {
    href: "/leaderboard",
    language: "sql",
    previewLines: [
      "SELECT * FROM users WHERE 1=1",
      "-- TODO: add authentication",
    ],
    rank: 3,
    score: 2.1,
  },
  {
    href: "/leaderboard",
    language: "python",
    previewLines: ["exec(user_input)", "password = '123456'", "# ship it"],
    rank: 4,
    score: 2.9,
  },
] as const;
