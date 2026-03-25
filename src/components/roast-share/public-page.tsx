import { ScoreRing } from "@/components/analysis";
import { Badge, Card, CardDescription, CardTitle } from "@/components/ui";
import type { ShareRoastContract } from "@/features/roast/share/share-contract";

interface RoastSharePublicPageProps {
  roast: ShareRoastContract;
}

export function RoastSharePublicPage({ roast }: RoastSharePublicPageProps) {
  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-10 text-[#FAFAFA] sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <section className="flex flex-col gap-8 border border-[#2A2A2A] bg-[#050505] p-6 lg:flex-row lg:items-center lg:justify-between lg:p-10">
          <div className="flex flex-col gap-4">
            <Badge className="w-fit" variant="critical">
              {`public roast // ${roast.verdict}`}
            </Badge>

            <div className="flex flex-col gap-3">
              <h1 className="text-3xl leading-tight text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
                {roast.verdictQuote}
              </h1>
              <p className="max-w-3xl text-sm leading-7 text-[#A1A1AA] [font-family:var(--font-ibm-plex-mono)] sm:text-base">
                {roast.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] [font-family:var(--font-jetbrains-mono)] sm:text-sm">
              <span>{`lang: ${roast.languageLabel}`}</span>
              <span>+</span>
              <span>{`${roast.lineCount} lines`}</span>
              <span>+</span>
              <span>{`share: ${roast.shareSlug}`}</span>
            </div>
          </div>

          <ScoreRing
            className="shrink-0 self-start lg:self-center"
            size={160}
            value={roast.score}
          />
        </section>

        <Card className="gap-4 p-6" tone="dark">
          <CardTitle>why this page exists</CardTitle>
          <CardDescription className="text-sm leading-7 text-[#A1A1AA]">
            Shared roast links only expose a public verdict snapshot for
            completed analyses. Private source code and full report internals
            stay off this route.
          </CardDescription>
        </Card>
      </div>
    </main>
  );
}
