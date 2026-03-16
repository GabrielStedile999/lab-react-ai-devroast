import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const cardVariants = tv({
  base: "flex flex-col gap-3 rounded-none border p-5 shadow-[0_18px_60px_-40px_rgba(0,0,0,0.45)]",
  variants: {
    tone: {
      dark: "border-[#2A2A2A] bg-[#0A0A0A] text-[#FAFAFA]",
      light: "border-zinc-200 bg-white text-zinc-950",
    },
  },
  defaultVariants: {
    tone: "dark",
  },
});

export type CardVariantProps = VariantProps<typeof cardVariants>;

export interface CardProps
  extends ComponentPropsWithoutRef<"div">,
    CardVariantProps {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, tone, ...props }, ref) => {
    return (
      <div
        className={cn(cardVariants({ tone }), className)}
        ref={ref}
        {...props}
      />
    );
  },
);

Card.displayName = "Card";

export interface CardHeaderProps extends ComponentPropsWithoutRef<"div"> {}

export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={cn("flex flex-col gap-3", className)}
        ref={ref}
        {...props}
      />
    );
  },
);

CardHeader.displayName = "CardHeader";

export interface CardContentProps extends ComponentPropsWithoutRef<"div"> {}

export const CardContent = forwardRef<HTMLDivElement, CardContentProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={cn("flex flex-col gap-3", className)}
        ref={ref}
        {...props}
      />
    );
  },
);

CardContent.displayName = "CardContent";

export interface CardTitleProps extends ComponentPropsWithoutRef<"h3"> {}

export const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, ...props }, ref) => {
    return (
      <h3
        className={cn(
          "text-[13px] leading-5 font-normal text-current [font-family:var(--font-jetbrains-mono)]",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);

CardTitle.displayName = "CardTitle";

export interface CardDescriptionProps extends ComponentPropsWithoutRef<"p"> {}

export const CardDescription = forwardRef<
  HTMLParagraphElement,
  CardDescriptionProps
>(({ className, ...props }, ref) => {
  return (
    <p
      className={cn(
        "text-xs leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

CardDescription.displayName = "CardDescription";
