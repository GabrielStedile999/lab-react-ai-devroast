import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const tableRowVariants = tv({
  base: "flex w-full items-center gap-6 border-b border-[#2A2A2A] px-5 py-4 [font-family:var(--font-jetbrains-mono)] transition-colors duration-150 ease-out",
  variants: {
    interactive: {
      true: "cursor-pointer hover:bg-white/[0.02]",
      false: "cursor-default",
    },
  },
  defaultVariants: {
    interactive: false,
  },
});

type ScoreTone = "critical" | "neutral" | "success" | "warning";

type RankTone = "accent" | "muted";

const scoreToneClasses: Record<ScoreTone, string> = {
  critical: "text-[#EF4444]",
  neutral: "text-[#6B7280]",
  success: "text-[#10B981]",
  warning: "text-[#F59E0B]",
};

function resolveScoreTone(score: number): ScoreTone {
  if (score <= 3) {
    return "critical";
  }

  if (score <= 6.5) {
    return "warning";
  }

  return "success";
}

function formatRank(rank: number | string) {
  return typeof rank === "number" ? rank.toString() : rank;
}

function formatScore(score: number) {
  return Number.isInteger(score) ? score.toFixed(1) : score.toString();
}

export type TableRowVariantProps = VariantProps<typeof tableRowVariants>;

export interface TableRowProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children">,
    TableRowVariantProps {
  href?: string;
  language: string;
  previewLines?: string[];
  rank: number | string;
  rankTone?: RankTone;
  score: number;
  scoreTone?: ScoreTone;
  showRankPrefix?: boolean;
  snippetPreview?: string;
  trailingContent?: ReactNode;
}

function TableRowContent({
  language,
  previewLines,
  rank,
  rankTone,
  score,
  scoreTone,
  showRankPrefix,
  snippetPreview,
  trailingContent,
}: Omit<TableRowProps, "className" | "href" | keyof TableRowVariantProps>) {
  const resolvedTone = scoreTone ?? resolveScoreTone(score);
  const resolvedRank = showRankPrefix
    ? `#${formatRank(rank)}`
    : formatRank(rank);
  const resolvedPreviewLines =
    previewLines && previewLines.length > 0
      ? previewLines
      : snippetPreview
        ? [snippetPreview]
        : [];

  return (
    <>
      <div
        className={cn(
          "w-10 shrink-0 text-[13px]",
          rankTone === "accent" ? "text-[#F59E0B]" : "text-[#4B5563]",
        )}
      >
        {resolvedRank}
      </div>
      <div
        className={cn(
          "w-[60px] shrink-0 text-[13px] font-bold",
          scoreToneClasses[resolvedTone],
        )}
      >
        {formatScore(score)}
      </div>
      <div className="min-w-0 flex-1 text-xs leading-4 text-[#6B7280]">
        {resolvedPreviewLines.map((line, index) => (
          <span
            className={cn(
              "block truncate",
              index === 0 ? "text-[#FAFAFA]" : "text-[#8B8B8B]",
            )}
            key={`${resolvedRank}-${line}`}
          >
            {line}
          </span>
        ))}
      </div>
      <div className="w-[100px] shrink-0 text-right text-xs text-[#4B5563]">
        {language}
      </div>
      {trailingContent ? (
        <div className="shrink-0">{trailingContent}</div>
      ) : null}
    </>
  );
}

export function TableRow({
  className,
  href,
  interactive,
  language,
  previewLines,
  rank,
  rankTone,
  score,
  scoreTone,
  showRankPrefix = true,
  snippetPreview,
  trailingContent,
  id,
  style,
  title,
  ...props
}: TableRowProps) {
  const sharedClassName = cn(
    tableRowVariants({ interactive: interactive ?? Boolean(href) }),
    className,
  );

  if (href) {
    return (
      <Link
        className={sharedClassName}
        href={href}
        id={id}
        style={style}
        title={title}
      >
        <TableRowContent
          language={language}
          previewLines={previewLines}
          rank={rank}
          rankTone={rankTone}
          score={score}
          scoreTone={scoreTone}
          showRankPrefix={showRankPrefix}
          snippetPreview={snippetPreview}
          trailingContent={trailingContent}
        />
      </Link>
    );
  }

  return (
    <div
      className={sharedClassName}
      id={id}
      style={style}
      title={title}
      {...props}
    >
      <TableRowContent
        language={language}
        previewLines={previewLines}
        rank={rank}
        rankTone={rankTone}
        score={score}
        scoreTone={scoreTone}
        showRankPrefix={showRankPrefix}
        snippetPreview={snippetPreview}
        trailingContent={trailingContent}
      />
    </div>
  );
}
