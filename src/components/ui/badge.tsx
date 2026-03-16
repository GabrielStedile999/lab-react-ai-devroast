import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const badgeVariants = tv({
  base: "inline-flex items-center gap-2 whitespace-nowrap rounded-none [font-family:var(--font-jetbrains-mono)]",
  variants: {
    size: {
      sm: "text-[11px]",
      md: "text-xs",
      lg: "text-[13px]",
    },
    variant: {
      critical: "text-[#EF4444]",
      warning: "text-[#F59E0B]",
      success: "text-[#10B981]",
      neutral: "text-[#6B7280]",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "neutral",
  },
});

export const badgeDotVariants = tv({
  base: "shrink-0 rounded-full",
  variants: {
    size: {
      sm: "size-1.5",
      md: "size-2",
      lg: "size-2",
    },
    variant: {
      critical: "bg-[#EF4444]",
      warning: "bg-[#F59E0B]",
      success: "bg-[#10B981]",
      neutral: "bg-[#6B7280]",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "neutral",
  },
});

export type BadgeVariantProps = VariantProps<typeof badgeVariants>;

export interface BadgeProps
  extends ComponentPropsWithoutRef<"span">,
    BadgeVariantProps {
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, className, dot = true, size, variant, ...props }, ref) => {
    return (
      <span
        className={cn(badgeVariants({ size, variant }), className)}
        ref={ref}
        {...props}
      >
        {dot ? (
          <span
            aria-hidden="true"
            className={badgeDotVariants({ size, variant })}
          />
        ) : null}
        <span>{children}</span>
      </span>
    );
  },
);

Badge.displayName = "Badge";
