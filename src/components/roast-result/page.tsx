import Link from "next/link";
import { Suspense } from "react";

import { ScoreRing } from "@/components/analysis";
import {
  Badge,
  Card,
  CardDescription,
  CardTitle,
  CodeBlock,
  DiffLine,
  SectionTitle,
  TerminalHeader,
} from "@/components/ui";
import type { RoastReportCompletedData } from "@/trpc/types";

interface RoastResultPageProps {
  roast: RoastReportCompletedData;
}

function badgeVariantFromTone(
  tone: RoastReportCompletedData["issues"][number]["tone"],
) {
  switch (tone) {
    case "critical":
      return "critical" as const;
    case "warning":
      return "warning" as const;
    default:
      return "success" as const;
  }
}

export async function RoastResultPage({ roast }: RoastResultPageProps) {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 py-10 sm:px-8 lg:px-20">
        <section className="flex flex-col gap-10 lg:flex-row lg:items-center">
          <ScoreRing size={180} value={roast.score} />

          <div className="flex flex-1 flex-col gap-4">
            <Badge className="w-fit" variant="critical">
              {`verdict: ${roast.verdict}`}
            </Badge>

            <p className="max-w-4xl text-xl leading-[1.5] text-[#FAFAFA] [font-family:var(--font-ibm-plex-mono)]">
              {roast.verdictQuote}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
              <span>{`lang: ${roast.languageLabel}`}</span>
              <span>·</span>
              <span>{`${roast.lineCount} lines`}</span>
            </div>

            <div>
              <Link
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap border border-[#2A2A2A] bg-transparent px-4 py-2 text-xs font-normal text-[#FAFAFA] transition-colors duration-150 ease-out hover:bg-white/[0.04] [font-family:var(--font-jetbrains-mono)]"
                href={`/roast/${roast.id}`}
              >
                $ share_roast
              </Link>
            </div>
          </div>
        </section>

        <div className="h-px w-full bg-[#2A2A2A]" />

        <section className="flex flex-col gap-4">
          <SectionTitle>your_submission</SectionTitle>
          <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
            <TerminalHeader caption={roast.codeFilename} />
            <Suspense fallback={null}>
              <CodeBlock code={roast.code} lang={roast.codeLanguage} />
            </Suspense>
          </div>
        </section>

        <div className="h-px w-full bg-[#2A2A2A]" />

        <section className="flex flex-col gap-6">
          <SectionTitle>detailed_analysis</SectionTitle>

          <div className="grid gap-5 md:grid-cols-2">
            {roast.issues.map((issue) => (
              <Card className="gap-3 p-5" key={issue.id}>
                <Badge
                  className="w-fit"
                  variant={badgeVariantFromTone(issue.tone)}
                >
                  {issue.tone}
                </Badge>
                <CardTitle>{issue.title}</CardTitle>
                <CardDescription>{issue.description}</CardDescription>
              </Card>
            ))}
          </div>
        </section>

        <div className="h-px w-full bg-[#2A2A2A]" />

        <section className="flex flex-col gap-6">
          <SectionTitle>suggested_fix</SectionTitle>

          <div className="overflow-hidden border border-[#2A2A2A] bg-[#111111]">
            <TerminalHeader caption={roast.diffFilename} showDots={false} />
            <div className="py-1">
              {roast.diffLines.map((line) => (
                <DiffLine
                  code={line.code}
                  key={line.id}
                  variant={line.variant}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
