import assert from "node:assert/strict";
import test from "node:test";

import type {
  RoastShareLookup,
  RoastShareRecord,
} from "@/features/roast/server";

import {
  mapRoastShareRecordToContract,
  resolveSharedRoastBySlug,
} from "./share-contract";

const baseRecord = {
  description: "Small cleanup, much better posture.",
  languageLabel: "typescript",
  lineCount: 4,
  score: 7.2,
  shareSlug: "shared-roast",
  verdict: "solid",
  verdictQuote: '"the types survived, barely."',
} satisfies RoastShareRecord;

function createLookup(record: RoastShareRecord | null): RoastShareLookup {
  return {
    getSharedRoastBySlug: async () => record,
  };
}

test("completed reports map to the share-safe payload", () => {
  const result = mapRoastShareRecordToContract(baseRecord);

  assert.deepEqual(result, {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "shared-roast",
    verdict: "solid",
    verdictQuote: '"the types survived, barely."',
  });
});

test("private and internal report fields are not exposed in the share-safe payload", () => {
  const result = mapRoastShareRecordToContract(baseRecord);

  assert.ok(result);
  assert.deepEqual(Object.keys(result).sort(), [
    "description",
    "languageLabel",
    "lineCount",
    "score",
    "shareSlug",
    "verdict",
    "verdictQuote",
  ]);
});

test("resolveSharedRoastBySlug maps a looked-up share record", async () => {
  const result = await resolveSharedRoastBySlug("shared-roast", {
    lookup: createLookup(baseRecord),
  });

  assert.deepEqual(result, baseRecord);
});

test("missing share lookup resolves to null", async () => {
  assert.equal(mapRoastShareRecordToContract(null), null);

  const result = await resolveSharedRoastBySlug("missing-roast", {
    lookup: createLookup(null),
  });

  assert.equal(result, null);
});
