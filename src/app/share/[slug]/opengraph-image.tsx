import ImageResponse from "@takumi-rs/image-response";
import { notFound } from "next/navigation";

import {
  RoastShareOgCard,
  type RoastShareOgCardData,
} from "@/components/roast-share/og-card";
import {
  resolveSharedRoastBySlug,
  type ShareRoastContract,
  ShareRoastContractError,
  shareRoastContractSchema,
} from "@/features/roast/share/share-contract";

interface ShareOgImageProps {
  params: Promise<{ slug: string }>;
}

export const alt = "devroast share card";
export const contentType = "image/png";
export const size = {
  height: 630,
  width: 1200,
};

const fallbackQuote = "public roast snapshot";

function formatScore(score: number) {
  if (!Number.isFinite(score)) {
    return "score unavailable";
  }

  return String(Math.max(0, Math.min(100, Math.round(score * 10))));
}

function createFallbackCard(slug: string): RoastShareOgCardData {
  return {
    description: fallbackQuote,
    languageLabel: "unknown",
    lineCountLabel: "lines unavailable",
    scoreLabel: "score unavailable",
    shareSlug: slug,
    verdict: "share snapshot",
    verdictQuote: fallbackQuote,
  };
}

function mapRoastToOgCard(slug: string, roast: unknown): RoastShareOgCardData {
  const parsed = shareRoastContractSchema.safeParse(roast);

  if (!parsed.success) {
    return createFallbackCard(slug);
  }

  return {
    description: parsed.data.description,
    languageLabel: parsed.data.languageLabel,
    lineCountLabel: `${parsed.data.lineCount} lines`,
    scoreLabel: formatScore(parsed.data.score),
    shareSlug: parsed.data.shareSlug,
    verdict: parsed.data.verdict,
    verdictQuote: parsed.data.verdictQuote,
  };
}

export default async function OpenGraphImage(props: ShareOgImageProps) {
  const { slug } = await props.params;
  let roast: ShareRoastContract | null;

  try {
    roast = await resolveSharedRoastBySlug(slug);
  } catch (error) {
    if (error instanceof ShareRoastContractError) {
      const fallbackCard = createFallbackCard(slug);

      return new ImageResponse(<RoastShareOgCard roast={fallbackCard} />, {
        height: size.height,
        width: size.width,
      });
    }

    throw error;
  }

  if (!roast) {
    notFound();
  }

  const card = mapRoastToOgCard(slug, roast);

  return new ImageResponse(<RoastShareOgCard roast={card} />, {
    height: size.height,
    width: size.width,
  });
}
