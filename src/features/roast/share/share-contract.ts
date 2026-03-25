import { cache } from "react";
import { z } from "zod";

import {
  createDatabaseRoastShareLookup,
  type RoastShareLookup,
  type RoastShareRecord,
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
  lookup?: RoastShareLookup;
}

const resolveSharedRoastBySlugFromDatabase = cache(
  async (shareSlug: string) => {
    const record =
      await createDatabaseRoastShareLookup().getSharedRoastBySlug(shareSlug);

    return mapRoastShareRecordToContract(record);
  },
);

export function mapRoastShareRecordToContract(
  record: RoastShareRecord | null,
): ShareRoastContract | null {
  if (!record) {
    return null;
  }

  return shareRoastContractSchema.parse(record);
}

export async function resolveSharedRoastBySlug(
  shareSlug: string,
  options: ResolveSharedRoastBySlugOptions = {},
) {
  if (!options.lookup) {
    return resolveSharedRoastBySlugFromDatabase(shareSlug);
  }

  const record = await options.lookup.getSharedRoastBySlug(shareSlug);

  return mapRoastShareRecordToContract(record);
}
