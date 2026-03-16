import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const sectionTitleVariants = tv({
  base: "inline-flex items-center gap-2 [font-family:var(--font-jetbrains-mono)]",
  variants: {
    size: {
      sm: "text-xs",
      md: "text-sm",
      lg: "text-base",
    },
    tone: {
      default: "text-[#FAFAFA]",
      muted: "text-[#6B7280]",
    },
  },
  defaultVariants: {
    size: "md",
    tone: "default",
  },
});

export const sectionTitleMarkerVariants = tv({
  base: "font-bold text-[#10B981]",
  variants: {
    size: {
      sm: "text-xs",
      md: "text-sm",
      lg: "text-base",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export const sectionTitleLabelVariants = tv({
  base: "font-bold",
  variants: {
    size: {
      sm: "text-xs",
      md: "text-sm",
      lg: "text-base",
    },
    tone: {
      default: "text-[#FAFAFA]",
      muted: "text-[#6B7280]",
    },
  },
  defaultVariants: {
    size: "md",
    tone: "default",
  },
});

export type SectionTitleVariantProps = VariantProps<
  typeof sectionTitleVariants
>;

export interface SectionTitleProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children">,
    SectionTitleVariantProps {
  children: ReactNode;
  marker?: ReactNode;
}

export function SectionTitle({
  children,
  className,
  marker = "//",
  size,
  tone,
  ...props
}: SectionTitleProps) {
  return (
    <div
      className={cn(sectionTitleVariants({ size, tone }), className)}
      {...props}
    >
      <span className={sectionTitleMarkerVariants({ size })}>{marker}</span>
      <span className={sectionTitleLabelVariants({ size, tone })}>
        {children}
      </span>
    </div>
  );
}
