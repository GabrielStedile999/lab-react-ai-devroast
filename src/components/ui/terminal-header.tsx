import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const terminalHeaderVariants = tv({
  base: "flex h-10 items-center gap-3 px-4 [font-family:var(--font-jetbrains-mono)]",
  variants: {
    divider: {
      true: "border-b",
      false: "border-b-0",
    },
    tone: {
      dark: "border-[#2A2A2A] bg-transparent text-[#4B5563]",
      light: "border-zinc-200 bg-transparent text-zinc-500",
    },
  },
  defaultVariants: {
    divider: true,
    tone: "dark",
  },
});

export const terminalHeaderDotVariants = tv({
  base: "size-2.5 rounded-full",
  variants: {
    color: {
      amber: "bg-[#F59E0B]",
      green: "bg-[#10B981]",
      red: "bg-[#EF4444]",
    },
  },
});

export type TerminalHeaderVariantProps = VariantProps<
  typeof terminalHeaderVariants
>;

export interface TerminalHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children">,
    TerminalHeaderVariantProps {
  caption?: ReactNode;
  children?: ReactNode;
  showDots?: boolean;
}

export function TerminalHeader({
  caption,
  children,
  className,
  divider,
  showDots = true,
  tone,
  ...props
}: TerminalHeaderProps) {
  return (
    <div
      className={cn(terminalHeaderVariants({ divider, tone }), className)}
      {...props}
    >
      {showDots ? (
        <>
          <span
            aria-hidden="true"
            className={terminalHeaderDotVariants({ color: "red" })}
          />
          <span
            aria-hidden="true"
            className={terminalHeaderDotVariants({ color: "amber" })}
          />
          <span
            aria-hidden="true"
            className={terminalHeaderDotVariants({ color: "green" })}
          />
        </>
      ) : null}

      {children}

      {caption ? <span className="ml-auto text-xs">{caption}</span> : null}
    </div>
  );
}
