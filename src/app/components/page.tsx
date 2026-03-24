import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { type ReactNode, Suspense } from "react";

import { ScoreRing } from "@/components/analysis";
import { Navbar } from "@/components/app-shell";
import { TableRow } from "@/components/leaderboard";
import {
  Badge,
  type BadgeProps,
  Button,
  type ButtonProps,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CodeBlock,
  DiffLine,
  Input,
  SectionTitle,
  Switch,
  TerminalHeader,
  Textarea,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "UI Components",
  description: "Visual showcase for reusable UI primitives.",
};

const buttonVariants = [
  "primary",
  "secondary",
  "ghost",
  "outline",
  "destructive",
] as const satisfies ReadonlyArray<NonNullable<ButtonProps["variant"]>>;

const badgeVariants = [
  "critical",
  "warning",
  "success",
  "neutral",
] as const satisfies ReadonlyArray<NonNullable<BadgeProps["variant"]>>;

const buttonVariantLabels: Record<(typeof buttonVariants)[number], string> = {
  primary: "$ roast_my_code",
  secondary: "$ share_roast",
  ghost: "$ view_all >>",
  outline: "$ preview_output",
  destructive: "$ delete_snippet",
};

const badgeLabels: Record<(typeof badgeVariants)[number], string> = {
  critical: "critical",
  warning: "warning",
  success: "good",
  neutral: "queued",
};

const sampleCode = `function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }
}`;

const leaderboardRows = [
  {
    language: "javascript",
    rank: 1,
    score: 2.1,
    snippetPreview: "function calculateTotal(items) { var total = 0; ...",
  },
  {
    language: "typescript",
    rank: 2,
    score: 4.8,
    snippetPreview: "async function roastSubmission(input: Submission) { ...",
  },
  {
    language: "python",
    rank: 3,
    score: 8.4,
    snippetPreview:
      "def collect_findings(report: dict[str, Any]) -> list[str]: ...",
  },
] as const;

interface ShowcaseSectionProps {
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}

function ShowcaseSection({
  children,
  description,
  eyebrow,
  title,
}: ShowcaseSectionProps) {
  return (
    <section className="space-y-6 border border-[#2A2A2A] bg-[#0A0A0A] p-6 shadow-[0_24px_90px_-60px_rgba(0,0,0,0.9)] sm:p-8">
      <div className="space-y-3">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#10B981] [font-family:var(--font-jetbrains-mono)]">
          {`// ${eyebrow}`}
        </p>
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-[#FAFAFA] sm:text-3xl">
            {title}
          </h2>
          <p className="max-w-3xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)] sm:text-base">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

async function ComponentsShowcaseCodeBlock() {
  "use cache";
  cacheLife("hours");

  return <CodeBlock code={sampleCode} lang="javascript" />;
}

export default async function ComponentsPage() {
  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-[#FAFAFA] sm:px-6 lg:px-8 lg:py-14">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        <section className="overflow-hidden border border-[#2A2A2A] bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_32%),linear-gradient(180deg,#090909_0%,#050505_100%)] shadow-[0_28px_120px_-48px_rgba(16,185,129,0.32)]">
          <div className="grid gap-8 px-6 py-8 sm:px-8 sm:py-10 lg:grid-cols-[1.65fr_0.95fr] lg:px-10">
            <div className="space-y-5">
              <p className="text-[11px] uppercase tracking-[0.32em] text-[#10B981] [font-family:var(--font-jetbrains-mono)]">
                {"// component_library"}
              </p>
              <div className="space-y-3">
                <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-[#FAFAFA] sm:text-5xl">
                  Small UI primitives shaped by the Pencil source.
                </h1>
                <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)] sm:text-base">
                  This route is the visual lab for our reusable components in
                  `src/components/ui`. The current set covers the most
                  repeatable pieces from the selected Pencil library: buttons,
                  switches, badges, cards, fields, section helpers, diff lines,
                  and server-rendered code blocks.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="border border-[#2A2A2A] bg-black/30 p-5">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  Route
                </p>
                <p className="mt-3 text-2xl font-semibold text-[#FAFAFA]">
                  /components
                </p>
              </div>
              <div className="border border-[#2A2A2A] bg-[#07110d] p-5">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#10B981] [font-family:var(--font-jetbrains-mono)]">
                  UI primitives
                </p>
                <p className="mt-3 text-2xl font-semibold text-[#FAFAFA]">
                  10 components
                </p>
              </div>
              <div className="border border-[#2A2A2A] bg-black/30 p-5 sm:col-span-2 lg:col-span-1">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  Behavior
                </p>
                <p className="mt-3 text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
                  `Switch` uses Base UI primitives, `CodeBlock` renders on the
                  server with Shiki using the `vesper` theme, and small display
                  helpers now reuse the same Pencil language.
                </p>
              </div>
              <div className="border border-[#2A2A2A] bg-black/30 p-5 sm:col-span-2 lg:col-span-1">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  App components
                </p>
                <p className="mt-3 text-2xl font-semibold text-[#FAFAFA]">
                  3 components
                </p>
              </div>
            </div>
          </div>
        </section>

        <ShowcaseSection
          description="The button family uses the Pencil button row as the baseline: an emerald CTA, a bordered secondary action, and a quieter navigational action. Additional outline and destructive variants keep the primitive flexible without breaking the original style language."
          eyebrow="buttons"
          title="Button"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
              <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                variants
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {buttonVariants.map((variant) => (
                  <Button key={variant} variant={variant}>
                    {buttonVariantLabels[variant]}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
              <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                sizes and states
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">$ roast</Button>
                <Button>$ roast_my_code</Button>
                <Button size="lg">$ ship_analysis</Button>
                <Button aria-label="Run code" size="icon">
                  $
                </Button>
                <Button disabled variant="secondary">
                  Disabled
                </Button>
              </div>
            </div>
          </div>
        </ShowcaseSection>

        <div className="grid gap-8 xl:grid-cols-[0.9fr_1.1fr]">
          <ShowcaseSection
            description="The switch is built with Base UI's Switch primitive and keeps the exact 40x22 track proportion from the Pencil reference, including the green active state and muted inactive label."
            eyebrow="toggle"
            title="Switch"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  default states
                </p>
                <div className="space-y-4">
                  <Switch defaultChecked label="roast mode" />
                  <Switch label="roast mode" />
                </div>
              </div>

              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  with description
                </p>
                <Switch
                  defaultChecked
                  description="Enable the more detailed critique pipeline."
                  label="deep analysis"
                />
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            description="Badges stay intentionally small and mono. They are useful for severity labels, status chips, and tiny metadata markers across cards, lists, and result summaries."
            eyebrow="badge_status"
            title="Badge"
          >
            <div className="flex flex-wrap items-center gap-6 border border-[#2A2A2A] bg-[#050505] p-5">
              {badgeVariants.map((variant) => (
                <Badge key={variant} variant={variant}>
                  {badgeLabels[variant]}
                </Badge>
              ))}
              <Badge dot={false} variant="success">
                shipped
              </Badge>
            </div>
          </ShowcaseSection>
        </div>

        <ShowcaseSection
          description="The card primitive mirrors the selected analysis card without hardcoding the product-specific copy. Header, title, and description stay composable so larger feature cards can be assembled from the same pieces."
          eyebrow="cards"
          title="Card"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <Badge variant="critical">critical</Badge>
                <CardTitle>using var instead of const/let</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  the var keyword is function-scoped rather than block-scoped,
                  which can lead to unexpected behavior and bugs. modern
                  javascript uses const for immutable bindings and let for
                  mutable ones.
                </CardDescription>
              </CardContent>
            </Card>

            <Card tone="light">
              <CardHeader>
                <Badge variant="warning">warning</Badge>
                <CardTitle className="text-zinc-950">
                  unbounded retries in network flow
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-zinc-600">
                  Light cards are useful for docs, settings, and neutral layouts
                  where the dark analysis surface would feel too heavy.
                </CardDescription>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button size="sm">$ fix_issue</Button>
                  <Button size="sm" variant="secondary">
                    $ inspect
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </ShowcaseSection>

        <div className="grid gap-8 xl:grid-cols-[1.08fr_0.92fr]">
          <ShowcaseSection
            description="Inputs and textareas follow the same dark editor-like surface language as the rest of the Pencil library. They stay intentionally lean: native props, mono typography, and just enough variants for light or dark surfaces."
            eyebrow="fields"
            title="Input + Textarea"
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  input sizes
                </p>
                <div className="space-y-3">
                  <Input fullWidth placeholder="snippet_name" size="sm" />
                  <Input fullWidth placeholder="roast_mode" />
                  <Input
                    fullWidth
                    placeholder="analysis_output_path"
                    size="lg"
                  />
                  <Input
                    fullWidth
                    placeholder="Light tone input"
                    tone="light"
                  />
                </div>
              </div>

              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  textarea tones
                </p>
                <div className="space-y-3">
                  <Textarea
                    fullWidth
                    placeholder="Paste your code. Get roasted."
                  />
                  <Textarea
                    fullWidth
                    placeholder="Add notes for the review run"
                    resize="none"
                    tone="light"
                  />
                </div>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            description="SectionTitle and TerminalHeader are tiny presentation helpers extracted straight from the library. They keep layout composition consistent without forcing larger, product-specific components into `src/components/ui`."
            eyebrow="helpers"
            title="SectionTitle + TerminalHeader"
          >
            <div className="grid gap-4">
              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  section title variants
                </p>
                <div className="flex flex-wrap items-center gap-5">
                  <SectionTitle>detailed_analysis</SectionTitle>
                  <SectionTitle size="sm">badge_status</SectionTitle>
                  <SectionTitle size="lg">code_block</SectionTitle>
                  <SectionTitle tone="muted">queued_section</SectionTitle>
                </div>
              </div>

              <div className="space-y-4 border border-[#2A2A2A] bg-[#050505] p-5">
                <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
                  terminal header tones
                </p>
                <div className="overflow-hidden border border-[#2A2A2A]">
                  <TerminalHeader caption="calculate.js" />
                  <div className="h-10 bg-[#111111]" />
                </div>
                <div className="overflow-hidden border border-zinc-200 bg-white">
                  <TerminalHeader caption="output.log" tone="light" />
                  <div className="h-10 bg-zinc-50" />
                </div>
              </div>
            </div>
          </ShowcaseSection>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.08fr_0.92fr]">
          <ShowcaseSection
            description="These are intentionally kept outside `src/components/ui` because they carry product meaning. Navbar belongs to the app shell, TableRow belongs to leaderboard/result lists, and ScoreRing belongs to analysis summaries. They are composed from the same primitives but live closer to the domain."
            eyebrow="composed_components"
            title="Navbar + TableRow + ScoreRing"
          >
            <div className="grid gap-4">
              <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
                <Navbar
                  items={[
                    { href: "/leaderboard", label: "leaderboard" },
                    { active: true, href: "/components", label: "components" },
                  ]}
                />
              </div>

              <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
                  {leaderboardRows.map((row) => (
                    <TableRow
                      href={`/snippets/${row.rank}`}
                      key={row.rank}
                      language={row.language}
                      rank={row.rank}
                      score={row.score}
                      snippetPreview={row.snippetPreview}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-center border border-[#2A2A2A] bg-[#050505] p-6">
                  <ScoreRing value={3.5} />
                </div>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            description="The code block is a server component. It highlights code with Shiki using the `vesper` theme and stays intentionally reusable; terminal chrome like traffic lights and filename labels are composed outside when needed."
            eyebrow="code_block"
            title="CodeBlock"
          >
            <div className="overflow-hidden border border-[#2A2A2A]">
              <TerminalHeader caption="calculate.js" />
              <Suspense fallback={null}>
                <ComponentsShowcaseCodeBlock />
              </Suspense>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            description="Diff lines are single-row primitives intended for review summaries, inline patch previews, or result explanations. They keep the red, green, and muted states from the Pencil reference."
            eyebrow="diff_line"
            title="DiffLine"
          >
            <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
              <DiffLine code="var total = 0;" variant="removed" />
              <DiffLine code="const total = 0;" variant="added" />
              <DiffLine
                code="for (let i = 0; i < items.length; i++) {"
                variant="context"
              />
            </div>
          </ShowcaseSection>
        </div>
      </div>
    </main>
  );
}
