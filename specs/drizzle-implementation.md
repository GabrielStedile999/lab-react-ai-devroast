# Drizzle + Postgres Spec

## Goal

Define the first persistent data model for `devroast` based on the current README and the Pencil layout, so the project can move from static mocks to real roast history, result pages, leaderboard data, and shareable outputs.

## Inputs reviewed

- `README.md` confirms the current product scope: code input, roast mode, roast results, leaderboard preview, and static data for now.
- Pencil `Screen 1 - Code Input` shows a submission flow with code editor, roast mode toggle, CTA, and homepage leaderboard preview.
- Pencil `Screen 2 - Roast Results` shows a persisted result with score ring, verdict, roast summary, submitted code, issue cards, and diff output.
- Pencil `Screen 3 - Shame Leaderboard` shows public ranked entries with score, language, line count, and snippet preview.
- Pencil `Screen 4 - OG Image` shows a share/public card generated from a roast result.

## Product assumptions for v1

- The app can work without authentication at first.
- Each roast starts from one submitted code snippet.
- A roast can be reprocessed later, so analysis data should not live directly on the submission row.
- Leaderboard entries come from completed public roast reports, not from a separate ranking table in v1.
- OG/share pages can be derived from a report using a public slug.

## Recommended schema

### 1. `roast_submissions`

Stores the original code and request metadata.

Suggested columns:

- `id` `uuid` primary key
- `public_id` `varchar(32)` unique not null for URLs that should not expose raw UUIDs
- `source_code` `text` not null
- `language` `programming_language` not null
- `mode` `roast_mode` not null
- `input_method` `submission_input_method` not null default `'paste'`
- `line_count` `integer` not null
- `char_count` `integer` not null
- `source_hash` `varchar(64)` not null
- `visibility` `roast_visibility` not null default `'private'`
- `author_name` `varchar(80)` null
- `session_id` `varchar(64)` null
- `created_at` `timestamp with time zone` not null default `now()`
- `updated_at` `timestamp with time zone` not null default `now()`

Notes:

- `source_hash` helps deduplicate repeated submissions and can support caching later.
- `session_id` is enough for anonymous history in v1; no `users` table is required yet.

### 2. `roast_reports`

Stores the computed roast result for a submission.

Suggested columns:

- `id` `uuid` primary key
- `submission_id` `uuid` not null references `roast_submissions.id` on delete cascade
- `status` `roast_report_status` not null default `'pending'`
- `score` `numeric(3,1)` null
- `verdict` `roast_verdict` null
- `summary` `text` null
- `short_headline` `varchar(160)` null
- `improved_code` `text` null
- `share_slug` `varchar(80)` unique null
- `provider` `llm_provider` null
- `model` `varchar(80)` null
- `provider_payload` `jsonb` null
- `error_message` `text` null
- `started_at` `timestamp with time zone` null
- `completed_at` `timestamp with time zone` null
- `published_at` `timestamp with time zone` null
- `created_at` `timestamp with time zone` not null default `now()`
- `updated_at` `timestamp with time zone` not null default `now()`

Notes:

- Keep this separate from `roast_submissions` so one snippet can be rerun with a different model or prompt version later.
- `share_slug` supports result pages and OG image generation without another table.
- `provider_payload` is useful for debugging structured AI output while the prompt format is still evolving.

### 3. `roast_findings`

Stores the issue cards shown in the analysis section.

Suggested columns:

- `id` `uuid` primary key
- `report_id` `uuid` not null references `roast_reports.id` on delete cascade
- `severity` `finding_severity` not null
- `category` `finding_category` not null
- `title` `varchar(160)` not null
- `description` `text` not null
- `order_index` `integer` not null
- `start_line` `integer` null
- `end_line` `integer` null
- `start_column` `integer` null
- `end_column` `integer` null
- `created_at` `timestamp with time zone` not null default `now()`

Notes:

- The Pencil layout already implies ordered cards with tone (`critical`, `warning`, `good`).
- Line and column positions are optional now, but they avoid a future schema change when inline highlights arrive.

### 4. `roast_diff_lines`

Stores the patch/diff block shown in the result screen.

Suggested columns:

- `id` `uuid` primary key
- `report_id` `uuid` not null references `roast_reports.id` on delete cascade
- `line_type` `diff_line_type` not null
- `old_line_number` `integer` null
- `new_line_number` `integer` null
- `content` `text` not null
- `order_index` `integer` not null
- `created_at` `timestamp with time zone` not null default `now()`

Notes:

- The UI is line-oriented, so storing diff rows directly is simpler than storing one big blob and parsing it later.
- If needed later, we can also persist a raw unified diff on `roast_reports` for export/debugging.

## Relationships

- `roast_submissions` 1 -> N `roast_reports`
- `roast_reports` 1 -> N `roast_findings`
- `roast_reports` 1 -> N `roast_diff_lines`

Recommended fetch shapes:

- Home/history card: `roast_submissions` + latest `roast_reports`
- Result page: one `roast_reports` + parent `roast_submissions` + `roast_findings` + `roast_diff_lines`
- Leaderboard: completed public `roast_reports` joined with `roast_submissions`
- OG image: one `roast_reports` joined with `roast_submissions`

## Enums

### `programming_language`

Start with the language set already aligned with the editor spec and UI:

- `javascript`
- `typescript`
- `tsx`
- `jsx`
- `python`
- `java`
- `go`
- `rust`
- `sql`
- `json`
- `yaml`
- `bash`
- `html`
- `css`
- `diff`
- `plaintext`

### `roast_mode`

- `honest`
- `full_roast`

Reason: README and Pencil mention a normal critique path plus a stronger roast mode.

### `submission_input_method`

- `paste`
- `typed`
- `imported`

### `roast_visibility`

- `private`
- `public`
- `unlisted`

Reason: leaderboard requires public entries, while shared result pages may later be better represented as unlisted.

### `roast_report_status`

- `pending`
- `processing`
- `completed`
- `failed`

### `roast_verdict`

- `needs_serious_help`
- `rough`
- `salvageable`
- `solid`
- `surprisingly_clean`

Reason: the Pencil result and OG card already expose a verdict field, and keeping it as an enum makes styling/ranking easier.

### `finding_severity`

- `critical`
- `warning`
- `good`

### `finding_category`

- `correctness`
- `security`
- `performance`
- `readability`
- `maintainability`
- `style`
- `architecture`
- `testing`
- `praise`
- `other`

### `diff_line_type`

- `context`
- `added`
- `removed`

### `llm_provider`

- `openai`
- `anthropic`
- `google`
- `groq`
- `mock`

## What we do not need yet

- `users`
- `accounts`
- `sessions` as a full auth system
- dedicated `leaderboard_entries`
- dedicated `og_images`
- `tags` or many-to-many taxonomy tables

These can be added later without blocking the current UI flows.

## Suggested Drizzle structure

```text
src/db/
  client.ts
  index.ts
  schema/
    enums.ts
    roast-submissions.ts
    roast-reports.ts
    roast-findings.ts
    roast-diff-lines.ts
  queries/
    leaderboard.ts
    roast-reports.ts
drizzle/
  0000_initial.sql
drizzle.config.ts
docker-compose.yml
```

## Docker Compose spec

Use Postgres locally via Docker Compose.

Recommended service:

- service name: `postgres`
- image: `postgres:17-alpine`
- exposed port: `5432:5432`
- named volume for persistence
- envs:
  - `POSTGRES_DB=devroast`
  - `POSTGRES_USER=devroast`
  - `POSTGRES_PASSWORD=devroast`

Recommended project envs:

- `DATABASE_URL=postgresql://devroast:devroast@localhost:5432/devroast`
- `DATABASE_DIRECT_URL=postgresql://devroast:devroast@localhost:5432/devroast`

## Drizzle implementation todos

- [ ] Add dependencies: `drizzle-orm`, `drizzle-kit`, `postgres`, `dotenv`
- [ ] Create `docker-compose.yml` with local Postgres and persistent volume
- [ ] Add `.env.example` with `DATABASE_URL` and `DATABASE_DIRECT_URL`
- [ ] Create `drizzle.config.ts` pointing to `src/db/schema` and `drizzle/`
- [ ] Create `src/db/schema/enums.ts` with all Postgres enums
- [ ] Create table files for submissions, reports, findings, and diff lines
- [ ] Add shared timestamp helpers and indexes inside schema definitions
- [ ] Create `src/db/client.ts` to expose the Drizzle database instance
- [ ] Add scripts to `package.json`: `db:up`, `db:down`, `db:generate`, `db:migrate`, `db:studio`
- [ ] Generate the initial migration and review SQL before applying it
- [ ] Seed at least one roast result and 3-5 leaderboard rows using the current mock content
- [ ] Replace static leaderboard mocks with a query over completed public reports
- [ ] Add a result query that returns report + submission + findings + diff lines in one shape
- [ ] Decide whether the app will create roasts synchronously in a server action or asynchronously through a job queue

## Recommended indexes

- `roast_submissions(public_id)` unique
- `roast_submissions(source_hash)`
- `roast_submissions(created_at desc)`
- `roast_reports(submission_id, created_at desc)`
- `roast_reports(status, created_at desc)`
- `roast_reports(share_slug)` unique
- `roast_reports(score asc)` for leaderboard sorting
- `roast_findings(report_id, order_index)` unique
- `roast_diff_lines(report_id, order_index)` unique

## Query rules

- Leaderboard should only include reports where `status = 'completed'` and submission/report visibility allows public display.
- Default ranking should sort by lowest score first, then oldest `published_at` or `created_at` first for deterministic ties.
- Result pages should prefer `share_slug`; internal dashboards can still use `id`.
- If a submission has multiple reports, UI should use the newest completed one unless a specific report is requested.

## Open decisions

- Should reruns create multiple reports per submission, or should v1 enforce exactly one report per submission?
- Should public leaderboard entries require explicit opt-in from the submitter?
- Should `improved_code` always be generated, or only when the model returns a confident patch?
- Do we want to persist the raw structured AI response in `provider_payload` for replay/debugging in production?

## Recommendation

For v1, implement exactly these 4 tables and 8 enums. It is the smallest schema that fully covers the current Pencil flows: submit code, persist a roast result, render findings and diff lines, publish share pages, and power the leaderboard from real data without premature auth or CMS complexity.
