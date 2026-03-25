import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RoastSharePublicPage } from "@/components/roast-share/public-page";
import {
  createRoastShareLookup,
  type RoastShareRecord,
} from "@/features/roast/server";

interface SharePageProps {
  params: Promise<{ slug: string }>;
}

function getPublicAppOrigin() {
  const origin = process.env.NEXT_PUBLIC_APP_ORIGIN;

  if (!origin) {
    throw new Error(
      "NEXT_PUBLIC_APP_ORIGIN is required for public share metadata.",
    );
  }

  return new URL(origin);
}

async function getSharedRoastOrNotFound(
  slug: string,
): Promise<RoastShareRecord> {
  const roast = await createRoastShareLookup().getSharedRoastBySlug(slug);

  if (!roast) {
    notFound();
  }

  return roast;
}

export async function generateMetadata(
  props: SharePageProps,
): Promise<Metadata> {
  const { slug } = await props.params;
  const roast = await getSharedRoastOrNotFound(slug);
  const metadataBase = getPublicAppOrigin();
  const ogImageUrl = new URL(`/share/${slug}/opengraph-image`, metadataBase);

  return {
    description: roast.description,
    metadataBase,
    openGraph: {
      description: roast.description,
      images: [ogImageUrl.toString()],
      title: `${roast.languageLabel} roast share | devroast`,
      type: "article",
      url: new URL(`/share/${slug}`, metadataBase).toString(),
    },
    title: `${roast.languageLabel} roast share | devroast`,
    twitter: {
      card: "summary_large_image",
      description: roast.description,
      images: [ogImageUrl.toString()],
      title: `${roast.languageLabel} roast share | devroast`,
    },
  };
}

async function SharePageContent({ params }: SharePageProps) {
  const { slug } = await params;
  const roast = await getSharedRoastOrNotFound(slug);

  return <RoastSharePublicPage roast={roast} />;
}

export default function SharePage({ params }: SharePageProps) {
  return (
    <Suspense fallback={null}>
      <SharePageContent params={params} />
    </Suspense>
  );
}
