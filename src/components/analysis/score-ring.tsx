import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/cn";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function formatScore(value: number) {
  return Number.isInteger(value) ? value.toFixed(1) : value.toString();
}

export interface ScoreRingProps extends ComponentPropsWithoutRef<"div"> {
  max?: number;
  size?: number;
  strokeWidth?: number;
  value: number;
}

export function ScoreRing({
  className,
  max = 10,
  size = 180,
  strokeWidth = 4,
  value,
  ...props
}: ScoreRingProps) {
  const clampedValue = clamp(value, 0, max);
  const progress = max === 0 ? 0 : clampedValue / max;
  const progressDegrees = Number((progress * 360).toFixed(2));
  const innerSize = size - strokeWidth * 2;

  return (
    <div
      className={cn(
        "relative isolate inline-flex items-center justify-center",
        className,
      )}
      style={{ height: size, width: size }}
      {...props}
    >
      <meter
        className="sr-only"
        max={max}
        min={0}
        value={clampedValue}
      >{`${formatScore(clampedValue)} out of ${max}`}</meter>

      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-[#2A2A2A]"
        style={{ borderWidth: strokeWidth }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(from -90deg, #10B981 0deg, #F59E0B ${progressDegrees}deg, transparent ${progressDegrees}deg 360deg)`,
          mask: `radial-gradient(farthest-side, transparent calc(100% - ${strokeWidth}px), #000 calc(100% - ${strokeWidth}px))`,
          WebkitMask: `radial-gradient(farthest-side, transparent calc(100% - ${strokeWidth}px), #000 calc(100% - ${strokeWidth}px))`,
        }}
      />

      <div
        className="absolute flex items-center justify-center gap-0.5 rounded-full bg-[#050505]"
        style={{ height: innerSize, width: innerSize }}
      >
        <span className="text-6xl leading-none font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]">
          {formatScore(clampedValue)}
        </span>
        <span className="mt-2 text-base leading-none text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
          /{max}
        </span>
      </div>
    </div>
  );
}
