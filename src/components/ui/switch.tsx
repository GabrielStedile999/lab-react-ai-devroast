"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useId,
} from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const switchRootVariants = tv({
  base: "peer inline-flex shrink-0 items-center rounded-full border border-transparent p-[3px] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:bg-[#10B981] data-[unchecked]:bg-[#2A2A2A]",
  variants: {
    size: {
      sm: "h-5 w-9",
      md: "h-[22px] w-10",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export const switchThumbVariants = tv({
  base: "block rounded-full transition-transform duration-150 ease-out data-[checked]:bg-[#0A0A0A] data-[unchecked]:bg-[#6B7280]",
  variants: {
    size: {
      sm: "size-3.5 data-[checked]:translate-x-4",
      md: "size-4 data-[checked]:translate-x-[18px]",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export const switchLabelVariants = tv({
  base: "text-xs [font-family:var(--font-jetbrains-mono)] transition-colors duration-150 ease-out peer-data-[checked]:text-[#10B981] peer-data-[unchecked]:text-[#6B7280]",
  variants: {
    size: {
      sm: "text-[11px]",
      md: "text-xs",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export type SwitchVariantProps = VariantProps<typeof switchRootVariants>;

export interface SwitchProps
  extends Omit<
      ComponentPropsWithoutRef<typeof BaseSwitch.Root>,
      "children" | "className" | "render"
    >,
    SwitchVariantProps {
  className?: string;
  description?: ReactNode;
  label?: ReactNode;
  labelClassName?: string;
  rootClassName?: string;
}

export const Switch = forwardRef<HTMLElement, SwitchProps>(
  (
    {
      className,
      description,
      id,
      label,
      labelClassName,
      rootClassName,
      size,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
      <div className={cn("flex items-center gap-3", className)}>
        <BaseSwitch.Root
          className={cn(switchRootVariants({ size }), rootClassName)}
          id={switchId}
          nativeButton
          ref={ref}
          render={<button type="button" />}
          {...props}
        >
          <BaseSwitch.Thumb className={switchThumbVariants({ size })} />
        </BaseSwitch.Root>

        {label || description ? (
          <label
            className="flex min-w-0 cursor-pointer items-center gap-2"
            htmlFor={switchId}
          >
            {label ? (
              <span
                className={cn(switchLabelVariants({ size }), labelClassName)}
              >
                {label}
              </span>
            ) : null}
            {description ? (
              <span className="whitespace-nowrap text-[11px] leading-5 text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
                {description}
              </span>
            ) : null}
          </label>
        ) : null}
      </div>
    );
  },
);

Switch.displayName = "Switch";
