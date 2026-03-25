import { z } from "zod";

import {
  createDatabaseRoastPersistence,
  type RoastPersistence,
  type RoastReportSnapshot,
  resolveStoredVerdictQuote,
} from "@/features/roast/server";

export const shareRoastContractSchema = z.object({
  description: z.string(),
  languageLabel: z.string(),
  lineCount: z.number().int().nonnegative(),
  score: z.number(),
  shareSlug: z.string().min(1),
  verdict: z.string(),
  verdictQuote: z.string(),
});

export type ShareRoastContract = z.infer<typeof shareRoastContractSchema>;

interface ResolveSharedRoastBySlugOptions {
  persistence?: Pick<RoastPersistence, "getReportByShareSlug">;
}

function resolveShareDescription(snapshot: RoastReportSnapshot) {
  return (
    snapshot.report.summary?.trim() ||
    snapshot.report.shortHeadline?.trim() ||
    ""
  );
}

export function mapRoastSnapshotToShareContract(
  snapshot: RoastReportSnapshot | null,
): ShareRoastContract | null {
  if (!snapshot) {
    return null;
  }

  if (snapshot.report.status !== "completed" || !snapshot.report.shareSlug) {
    return null;
  }

  return shareRoastContractSchema.parse({
    description: resolveShareDescription(snapshot),
    languageLabel: snapshot.submission.language,
    lineCount: snapshot.submission.lineCount,
    score: Number(snapshot.report.score ?? 0),
    shareSlug: snapshot.report.shareSlug,
    verdict: snapshot.report.verdict ?? "needs_serious_help",
    verdictQuote: resolveStoredVerdictQuote(
      snapshot.report.shortHeadline,
      snapshot.report.summary,
    ),
  });
}

export async function resolveSharedRoastBySlug(
  shareSlug: string,
  options: ResolveSharedRoastBySlugOptions = {},
) {
  const persistence = options.persistence ?? createDatabaseRoastPersistence();
  const snapshot = await persistence.getReportByShareSlug(shareSlug);

  return mapRoastSnapshotToShareContract(snapshot);
}
