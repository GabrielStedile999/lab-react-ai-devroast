"use client";

import { useState } from "react";

import { Button, Switch } from "@/components/ui";
import { CodeInputShell } from "./code-input-shell";
import { homeCodeSample, homeStats } from "./home-data";

export function HeroCodeInput() {
  const [code, setCode] = useState(homeCodeSample);
  const isSubmitDisabled = code.trim().length === 0;

  return (
    <section className="flex flex-col items-center gap-8 pt-20 text-center sm:pt-24">
      <div className="flex max-w-[41.5rem] flex-col items-center gap-3 px-4">
        <h1 className="flex items-center justify-center gap-3 whitespace-nowrap text-2xl leading-tight font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
          <span className="text-[#10B981]">$</span>
          <span>paste your code. get roasted.</span>
        </h1>
        <p className="text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
          {homeStats.subtitle}
        </p>
      </div>

      <div className="w-full max-w-[780px] px-4">
        <CodeInputShell onChange={setCode} value={code} />
      </div>

      <div className="flex w-full max-w-[780px] flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Switch
            defaultChecked
            description={homeStats.toggleHint}
            label="roast mode"
          />
        </div>

        <Button className="self-start sm:self-auto" disabled={isSubmitDisabled}>
          $ roast_my_code
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 px-4 text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
        <span>{homeStats.totalRoasts}</span>
        <span className="text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
          .
        </span>
        <span>{`avg score: ${homeStats.averageScore}`}</span>
      </div>
    </section>
  );
}
