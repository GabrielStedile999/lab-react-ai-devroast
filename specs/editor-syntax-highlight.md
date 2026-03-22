# Editor with Syntax Highlight

## Goal

Build the homepage editor so the user can paste or type code, get syntax highlight automatically, and optionally override the detected language manually.

## Conclusion

Recommended approach: build a lightweight custom editor inspired by ray.so, using a native `textarea` for input, a highlighted overlay for rendering, `highlight.js` only for auto-detection, and `Shiki` for the actual syntax colors.

Why this is the best fit for `devroast`:

- the product needs a paste-first editor, not a full IDE
- visual fidelity matters more than advanced IDE tooling
- we already use `shiki` in the project
- it keeps bundle and complexity lower than Monaco
- it gives tighter visual control than adopting a full editor framework first

## What ray.so does

Based on the public source code from `raycast/ray-so`:

- the editor is a `textarea` with a highlighted layer rendered on top
- input stays native, so paste/select/copy behavior feels natural
- `highlight.js` is used for `highlightAuto()` language detection
- `Shiki` is used for final highlighted rendering
- language selection supports both auto-detect and manual override
- languages are lazy-loaded into the highlighter
- the highlighter instance is long-lived and reused

Relevant ray.so files reviewed:

- `app/(navigation)/(code)/components/Editor.tsx`
- `app/(navigation)/(code)/components/HighlightedCode.tsx`
- `app/(navigation)/(code)/store/code.ts`
- `app/(navigation)/(code)/util/languages.ts`
- `app/(navigation)/(code)/components/LanguageControl.tsx`

## Options considered

### 1. Custom overlay editor with `textarea` + highlight layer

Pros:

- best visual control for the homepage
- native typing, paste, selection, and mobile behavior
- small mental model
- closest to ray.so
- easiest path to keep the editor looking like our Pencil design

Cons:

- we implement indentation, selection sync, and line-number behavior ourselves
- very large files can become expensive if we re-highlight too often

Verdict: best option for current scope.

### 2. CodeMirror 6

Pros:

- mature editor foundation
- excellent extension system
- built-in editing behaviors, history, selections, gutters, autocomplete path later
- better long-term foundation if the editor becomes more complex

Cons:

- more abstraction than we need right now
- harder to make it feel exactly like our custom visual shell
- language support and theming setup add more moving pieces than the lightweight approach

Verdict: best fallback if the editor scope grows beyond paste/edit/highlight.

### 3. Monaco Editor

Pros:

- richest editing experience
- powerful language tooling
- familiar VS Code-like behavior

Cons:

- much heavier than needed
- less aligned with a lightweight homepage editor
- weaker mobile fit
- overkill for the current product stage

Verdict: not recommended for the homepage editor.

## Recommended architecture

### Input model

- keep the editor as a client component
- use a controlled `textarea` as the source of truth
- render line numbers and highlighted code in a synchronized visual layer
- keep the current terminal shell/header styling already present in the app

### Highlight pipeline

- use `highlight.js` `highlightAuto()` only to guess the language
- restrict detection to a curated list of languages we actually support
- use `Shiki` to render final highlighted tokens or HTML
- cache and reuse a singleton highlighter instance
- lazy-load languages instead of bundling all grammars up front

### Language behavior

- default mode: auto-detect
- if detection confidence is weak, fall back to `plaintext`
- allow manual override in the editor UI
- once the user manually picks a language, stop auto-overriding until they switch back to auto mode

### Performance notes

- debounce auto-detection, especially on paste and rapid typing
- debounce or batch highlight updates for large snippets
- prefer fine-grained Shiki language imports for the browser path
- if highlighting becomes noticeably heavy, move the Shiki work to a web worker

## Suggested language list for v1

Start with the languages most likely to appear in `devroast`:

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

## UX rules

- empty editor keeps the CTA disabled
- paste should immediately update the editor and trigger detection
- manual language selection should be visible but secondary to the main flow
- show a small language badge or selector state like `TypeScript (auto)` or `Python`
- keep tab indentation support
- consider `Shift+Tab` and smart `Enter` indentation in a later step

## Implementation spec

### Phase 1

- replace the current plain editable shell with a real highlight overlay editor
- preserve current terminal framing and dark look
- add auto language detection on paste/typing
- add manual language picker on the homepage
- render syntax highlight with `Shiki`

### Phase 2

- add `Shift+Tab` dedent
- add smart newline indentation
- add persisted language choice or hash/query sync if useful
- evaluate worker-based highlighting if typing performance drops

## Libraries recommendation

- `shiki`: final syntax highlight
- `highlight.js`: language auto-detection only
- `@base-ui/react` or existing app primitives: language selector UI

Optional fallback:

- `@uiw/react-codemirror` if we later decide to move from a custom editor shell to a richer editor base

## Todos

- [ ] Define the exact v1 supported language subset
- [ ] Design the homepage language selector UI and its placement
- [ ] Create a client-side highlighter singleton with lazy language loading
- [ ] Implement auto-detect mode with `highlight.js`
- [ ] Implement manual language override with explicit `auto` mode
- [ ] Replace the current code input shell with textarea + highlighted overlay
- [ ] Keep cursor, selection, scroll, and line numbers visually synchronized
- [ ] Add typing safeguards for large pasted snippets
- [ ] Test paste flows with JS, TS, Python, SQL, JSON, and plain text
- [ ] Measure typing latency before considering worker offload

## Open decisions

- Should language choice persist only while editing, or survive reload/navigation?
- Do we want to expose the detected language as a visible part of the roast payload later?
- Should we support formatting in this editor, or keep formatting as a later enhancement?
