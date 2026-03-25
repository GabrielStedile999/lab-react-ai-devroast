import type { Metadata } from "next";

import {
  RoastResultEmptyState,
  RoastResultErrorState,
  RoastResultPage,
  RoastResultProcessingState,
} from "@/components/roast-result";
import { caller } from "@/trpc/server";

interface RoastPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Roast Result | devroast",
  description: "Roast result view for devroast.",
};

export default async function RoastPage({ params }: RoastPageProps) {
  const { id } = await params;
  const roastState = await caller.roastReports.getByRouteId({ id });

  if (!roastState) {
    return <RoastResultEmptyState routeId={id} />;
  }

  if (roastState.status === "processing") {
    return (
      <RoastResultProcessingState
        pollAfterMs={roastState.pollAfterMs}
        routeId={roastState.routeId}
      />
    );
  }

  if (roastState.status === "error") {
    return (
      <RoastResultErrorState
        message={roastState.message}
        routeId={roastState.routeId}
      />
    );
  }

  return <RoastResultPage roast={roastState.roast} />;
}
