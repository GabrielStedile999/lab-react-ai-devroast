# UI component patterns

These rules define how generic visual components inside `src/components/ui` should be created and maintained.

## Scope

- Use this folder only for reusable UI primitives shared across multiple pages or features.
- Keep feature-specific or page-specific components outside `src/components/ui`.
- Prioritize small, repeatable components over large composed sections.

## Export rules

- Always use named exports.
- Never use `default export`.
- Re-export public UI components through `src/components/ui/index.ts`.

## File structure

- One component per file whenever possible, for example: `button.tsx`, `switch.tsx`, `badge.tsx`.
- Keep the public API small and predictable.
- Export the component, its variant helper, and its public prop types when applicable.

Recommended shape for interactive primitives:

```tsx
"use client";

import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const componentVariants = tv({
  base: "",
  variants: {},
  defaultVariants: {},
});

export type ComponentVariantProps = VariantProps<typeof componentVariants>;

export interface ComponentProps
  extends ComponentPropsWithoutRef<"button">,
    ComponentVariantProps {}

export const Component = forwardRef<HTMLButtonElement, ComponentProps>(
  ({ className, type = "button", ...props }, ref) => {
    return (
      <button
        className={cn(componentVariants({}), className)}
        ref={ref}
        type={type}
        {...props}
      />
    );
  },
);

Component.displayName = "Component";
```

## Styling rules

- Use Tailwind utility classes as the default styling strategy.
- Use `tailwind-variants` when the component needs visual variants, sizes, states, or layout modifiers.
- Use `tailwind-merge` through `@/lib/cn` whenever classes can be composed or overridden.
- Keep base styles in the `base` section of `tv()` and reserve variants for true behavioral or visual differences.
- Prefer semantic variant names such as `primary`, `secondary`, `outline`, `ghost`, `destructive`.
- Prefer semantic size names such as `sm`, `md`, `lg`, `icon`.

## TypeScript rules

- Extend native HTML props using the proper React type, for example `ComponentPropsWithoutRef<"button">`.
- For primitive libraries, extend the primitive root props instead of inventing parallel types.
- Type variant props with `VariantProps<typeof componentVariants>`.
- Use `forwardRef` for interactive primitives such as button, switch, input, textarea, select, checkbox, and similar controls.
- Set sensible native defaults when appropriate, such as `type="button"` for buttons.

## API design rules

- Keep props aligned with the platform whenever possible before inventing custom props.
- Add custom props only when they represent reusable UI behavior.
- Prefer booleans for layout toggles like `fullWidth`.
- Avoid overly broad APIs with too many one-off variants.
- Keep server-only UI primitives as server components whenever no client interactivity is needed.

## Design source rules

- When a component originates from Pencil, use the selected element as the visual baseline.
- Preserve the important visual tokens from the source component: spacing, font family, font size, weight, radius, and colors.
- Generalize the component only after the base version matches the source.

## Accessibility rules

- Preserve native semantics of the underlying element.
- Keep visible focus styles.
- Support disabled states when the native element supports them.
- Do not remove keyboard behavior from native controls.
- Components with toggled state must expose an accessible label.

## Composition rules

- Prefer composing with `className` instead of creating many one-off props.
- Keep the component primitive and page-agnostic.
- If a component becomes domain-specific, move it out of `ui` into the relevant feature folder.

## Implementation checklist

- Add the component file in `src/components/ui`.
- Export it from `src/components/ui/index.ts`.
- Reuse `@/lib/cn` for class merging.
- Use `tailwind-variants` only when variants are actually needed.
- Extend native element props or primitive props.
- Use named exports only.
- Keep the visual baseline consistent with the Pencil source when applicable.
- Validate with `npm run check` and `npm run build` after changes.
