# Home Leaderboard Code Expand

## Goal

Show the full snippet content in the homepage shame leaderboard with syntax highlight, while keeping rows compact by default and expandable on demand.

## Context reviewed

- `src/components/leaderboard/leaderboard-section.tsx`
- `src/components/home/home-leaderboard-preview.tsx`
- `src/components/ui/code-block.tsx`
- `src/app/leaderboard/page.tsx`

## Decision

Use server-rendered code blocks inside the homepage leaderboard and rely on native `details/summary` disclosure for expansion. Keep the full leaderboard page unchanged and limit the expandable code treatment to the homepage preview.

## Scope

- In: full code snippet rendering on homepage and leaderboard rows, syntax highlight via `CodeBlock`, collapsed max-height preview, and click-to-expand behavior.
- Out: redesign of the leaderboard information architecture.

## Implementation outline

- Convert the homepage leaderboard preview back to a server component.
- Add a server-rendered expandable code row for leaderboard sections.
- Use `CodeBlock` with a clipped default height and `details` to reveal the full snippet.
- Keep Suspense + skeleton on the homepage wrapper and reuse the same row pattern on the full leaderboard page.
