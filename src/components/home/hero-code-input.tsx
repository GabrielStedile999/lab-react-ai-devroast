"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { detectEditorLanguage } from "@/lib/editor-detect-language";
import {
  type EditorLanguageId,
  getEditorLanguageLabel,
} from "@/lib/editor-languages";
import { useTRPC } from "@/trpc/client";

import { CodeInputShell, MAX_CODE_CHARACTERS } from "./code-input-shell";
import { homeCodeSample, homeStats } from "./home-data";

interface HeroCodeInputProps {
  children?: React.ReactNode;
  createRoastMutation?: HeroCodeInputMutationState;
  initialCode?: string;
  initialSelectedLanguage?: EditorLanguageId;
  router?: HeroCodeInputSubmitRouter;
}

interface HeroCodeInputSubmitResult {
  routeId: string;
}

interface HeroCodeInputSubmitMutation {
  mutateAsync(input: {
    language: Exclude<EditorLanguageId, "auto">;
    mode: "full_roast" | "honest";
    sourceCode: string;
  }): Promise<HeroCodeInputSubmitResult>;
}

interface HeroCodeInputMutationState extends HeroCodeInputSubmitMutation {
  error: { message: string } | null;
  isPending: boolean;
}

interface HeroCodeInputSubmitRouter {
  push(route: string): void;
}

interface CreateHeroCodeInputSubmitHandlerOptions {
  code: string;
  createRoast: HeroCodeInputSubmitMutation;
  effectiveLanguage: Exclude<EditorLanguageId, "auto">;
  isRoastModeEnabled: boolean;
  router: HeroCodeInputSubmitRouter;
}

export function createHeroCodeInputSubmitHandler({
  code,
  createRoast,
  effectiveLanguage,
  isRoastModeEnabled,
  router,
}: CreateHeroCodeInputSubmitHandlerOptions) {
  return async function handleCreateRoast() {
    const result = await createRoast.mutateAsync({
      language: effectiveLanguage,
      mode: isRoastModeEnabled ? "full_roast" : "honest",
      sourceCode: code,
    });

    router.push(`/roast/${result.routeId}`);
  };
}

interface HeroCodeInputContentProps {
  children?: React.ReactNode;
  createRoast: HeroCodeInputMutationState;
  initialCode?: string;
  initialSelectedLanguage?: EditorLanguageId;
  router: HeroCodeInputSubmitRouter;
}

function HeroCodeInputContent({
  children,
  createRoast,
  initialCode = homeCodeSample,
  initialSelectedLanguage = "auto",
  router: navigation,
}: HeroCodeInputContentProps) {
  const [code, setCode] = useState(initialCode);
  const [detectedLanguage, setDetectedLanguage] =
    useState<Exclude<EditorLanguageId, "auto">>("javascript");
  const [isRoastModeEnabled, setIsRoastModeEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState<EditorLanguageId>(
    initialSelectedLanguage,
  );
  const isSubmitDisabled =
    code.trim().length === 0 || code.length > MAX_CODE_CHARACTERS;
  const effectiveLanguage: Exclude<EditorLanguageId, "auto"> =
    selectedLanguage === "auto" ? detectedLanguage : selectedLanguage;
  const languageStatusLabel = useMemo(() => {
    if (selectedLanguage === "auto") {
      if (!code.trim()) {
        return "Auto detect";
      }

      return `${getEditorLanguageLabel(detectedLanguage)} (auto)`;
    }

    return getEditorLanguageLabel(selectedLanguage);
  }, [code, detectedLanguage, selectedLanguage]);
  const handleCreateRoast = createHeroCodeInputSubmitHandler({
    code,
    createRoast,
    effectiveLanguage,
    isRoastModeEnabled,
    router: navigation,
  });

  useEffect(() => {
    if (selectedLanguage !== "auto") {
      return;
    }

    setDetectedLanguage("plaintext");

    const timer = window.setTimeout(async () => {
      const language = await detectEditorLanguage(code);
      setDetectedLanguage(language as Exclude<EditorLanguageId, "auto">);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [code, selectedLanguage]);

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
        <CodeInputShell
          effectiveLanguage={effectiveLanguage}
          languageStatusLabel={languageStatusLabel}
          onChange={setCode}
          onLanguageChange={setSelectedLanguage}
          selectedLanguage={selectedLanguage}
          value={code}
        />
      </div>

      <div className="flex w-full max-w-[780px] flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Switch
            checked={isRoastModeEnabled}
            description={homeStats.toggleHint}
            label="roast mode"
            onCheckedChange={setIsRoastModeEnabled}
          />
        </div>

        <Button
          className="self-start sm:self-auto"
          disabled={isSubmitDisabled || createRoast.isPending}
          onClick={() => void handleCreateRoast()}
        >
          {createRoast.isPending ? "$ roasting..." : "$ roast_my_code"}
        </Button>
      </div>

      {createRoast.error ? (
        <p className="px-4 text-center text-xs text-[#EF4444] [font-family:var(--font-ibm-plex-mono)]">
          {createRoast.error.message}
        </p>
      ) : null}

      {children}
    </section>
  );
}

function HeroCodeInputWithRuntime({ children }: HeroCodeInputProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const createRoast = useMutation(
    trpc.roastReports.createRoast.mutationOptions(),
  );

  return (
    <HeroCodeInputContent createRoast={createRoast} router={router}>
      {children}
    </HeroCodeInputContent>
  );
}

export function HeroCodeInput({
  children,
  createRoastMutation,
  initialCode,
  initialSelectedLanguage,
  router,
}: HeroCodeInputProps) {
  if (createRoastMutation && router) {
    return (
      <HeroCodeInputContent
        createRoast={createRoastMutation}
        initialCode={initialCode}
        initialSelectedLanguage={initialSelectedLanguage}
        router={router}
      >
        {children}
      </HeroCodeInputContent>
    );
  }

  return <HeroCodeInputWithRuntime>{children}</HeroCodeInputWithRuntime>;
}
