import ImageResponse from "@takumi-rs/image-response";
import { notFound } from "next/navigation";
import { cache } from "react";

import {
  RoastShareOgCard,
  type RoastShareOgCardData,
  roastShareOgFontFamilies,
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
const fontRequestHeaders = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
};

const roastShareOgFonts = [
  {
    cssUrl:
      "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500&display=swap",
    name: roastShareOgFontFamilies.display,
    weight: 500,
  },
  {
    cssUrl:
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400&display=swap",
    name: roastShareOgFontFamilies.body,
    weight: 400,
  },
] as const;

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

function extractFontFileUrl(css: string) {
  const match = css.match(/src: url\(([^)]+)\) format\(['"]woff2['"]\)/);

  if (!match?.[1]) {
    throw new Error("Unable to resolve Takumi font asset URL.");
  }

  return match[1];
}

const loadRoastShareOgFonts = cache(async () => {
  return Promise.all(
    roastShareOgFonts.map(async (font) => {
      const cssResponse = await fetch(font.cssUrl, {
        headers: fontRequestHeaders,
      });

      if (!cssResponse.ok) {
        throw new Error(`Unable to load Takumi font CSS for ${font.name}.`);
      }

      const fontFileUrl = extractFontFileUrl(await cssResponse.text());
      const fontResponse = await fetch(fontFileUrl, {
        headers: fontRequestHeaders,
      });

      if (!fontResponse.ok) {
        throw new Error(`Unable to load Takumi font file for ${font.name}.`);
      }

      return {
        data: await fontResponse.arrayBuffer(),
        name: font.name,
        weight: font.weight,
      };
    }),
  );
});

export default async function OpenGraphImage(props: ShareOgImageProps) {
  const { slug } = await props.params;
  const fonts = await loadRoastShareOgFonts();
  let roast: ShareRoastContract | null;

  try {
    roast = await resolveSharedRoastBySlug(slug);
  } catch (error) {
    if (error instanceof ShareRoastContractError) {
      const fallbackCard = createFallbackCard(slug);

      return new ImageResponse(<RoastShareOgCard roast={fallbackCard} />, {
        fonts,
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
    fonts,
    height: size.height,
    width: size.width,
  });
}
