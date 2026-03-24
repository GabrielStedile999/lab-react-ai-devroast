"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";

interface HomeMetricsProps {
  averageScore: number;
  totalRoasts: number;
}

export function HomeMetrics({ averageScore, totalRoasts }: HomeMetricsProps) {
  const [animatedTotalRoasts, setAnimatedTotalRoasts] = useState(0);
  const [animatedAverageScore, setAnimatedAverageScore] = useState(0);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setAnimatedTotalRoasts(totalRoasts);
      setAnimatedAverageScore(averageScore);
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [averageScore, totalRoasts]);

  return (
    <div className="flex flex-wrap items-center justify-center gap-6 px-4 text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
      <span className="font-medium tabular-nums">
        <NumberFlow
          className="tabular-nums"
          format={{ maximumFractionDigits: 0 }}
          locales="en-US"
          respectMotionPreference
          value={animatedTotalRoasts}
        />{" "}
        codes roasted
      </span>

      <span className="text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
        .
      </span>

      <span className="font-medium tabular-nums">
        avg score:{" "}
        <NumberFlow
          className="tabular-nums"
          format={{
            maximumFractionDigits: 1,
            minimumFractionDigits: 1,
          }}
          locales="en-US"
          respectMotionPreference
          suffix="/10"
          value={animatedAverageScore}
        />
      </span>
    </div>
  );
}
