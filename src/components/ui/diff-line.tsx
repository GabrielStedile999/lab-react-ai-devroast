import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const diffLineVariants = tv({
  base: "flex items-center gap-2 overflow-x-auto px-4 py-2 text-[13px] [font-family:var(--font-jetbrains-mono)]",
  variants: {
    variant: {
      added: "bg-[#0A1A0F] text-[#FAFAFA]",
      removed: "bg-[#1A0A0A] text-[#6B7280]",
      context: "bg-transparent text-[#6B7280]",
    },
  },
  defaultVariants: {
    variant: "context",
  },
});

export const diffPrefixVariants = tv({
  base: "shrink-0",
  variants: {
    variant: {
      added: "text-[#10B981]",
      removed: "text-[#EF4444]",
      context: "text-[#4B5563]",
    },
  },
  defaultVariants: {
    variant: "context",
  },
});

const defaultPrefixes = {
  added: "+",
  context: " ",
  removed: "-",
} as const;

export type DiffLineVariantProps = VariantProps<typeof diffLineVariants>;

export interface DiffLineProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children">,
    DiffLineVariantProps {
  code: string;
  prefix?: string;
}

export const DiffLine = forwardRef<HTMLDivElement, DiffLineProps>(
  ({ className, code, prefix, variant, ...props }, ref) => {
    const resolvedVariant = variant ?? "context";

    return (
      <div
        className={cn(
          diffLineVariants({ variant: resolvedVariant }),
          className,
        )}
        ref={ref}
        {...props}
      >
        <span className={diffPrefixVariants({ variant: resolvedVariant })}>
          {prefix ?? defaultPrefixes[resolvedVariant]}
        </span>
        <code className="whitespace-pre">{code}</code>
      </div>
    );
  },
);

DiffLine.displayName = "DiffLine";
