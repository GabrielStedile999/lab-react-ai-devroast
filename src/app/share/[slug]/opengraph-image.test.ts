import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const routeFile = path.resolve(
  process.cwd(),
  "src/app/share/[slug]/opengraph-image.tsx",
);
const cardFile = path.resolve(
  process.cwd(),
  "src/components/roast-share/og-card.tsx",
);

interface SharedRoastRecord {
  description: string;
  languageLabel: string;
  lineCount: number;
  score: number;
  shareSlug: string;
  verdict: string;
  verdictQuote: string;
}

declare global {
  var __TEST_SHARE_OG_LOOKUP__:
    | {
        calls: string[];
        errorKind: "malformed" | "unexpected" | null;
        roast: unknown;
      }
    | undefined;
}

function rewriteImports(source: string, replacements: Record<string, string>) {
  return Object.entries(replacements).reduce(
    (current, [from, to]) =>
      current.replaceAll(`from "${from}"`, `from ${JSON.stringify(to)}`),
    source,
  );
}

function renderNodeToText(node: unknown): string {
  if (node == null || typeof node === "boolean") {
    return "";
  }

  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(renderNodeToText).join(" ");
  }

  if (typeof node === "object" && "type" in node && "props" in node) {
    const element = node as {
      props: { children?: unknown };
      type: string | symbol | ((props: Record<string, unknown>) => unknown);
    };

    if (typeof element.type === "function") {
      return renderNodeToText(element.type(element.props));
    }

    return renderNodeToText(element.props.children);
  }

  return "";
}

async function loadOgRouteModule(
  roast: unknown,
  errorKind: "malformed" | "unexpected" | null = null,
) {
  const tempDir = await mkdtemp(path.join(process.cwd(), ".share-og-test-"));

  globalThis.__TEST_SHARE_OG_LOOKUP__ = {
    calls: [],
    errorKind,
    roast,
  };

  const nextNavigationFile = path.join(tempDir, "next-navigation.mjs");
  const shareContractFile = path.join(tempDir, "share-contract.mjs");
  const takumiFile = path.join(tempDir, "takumi.mjs");
  const ogCardModuleFile = path.join(tempDir, "og-card.mjs");
  const routeModuleFile = path.join(tempDir, "opengraph-image.mjs");

  await Promise.all([
    writeFile(
      nextNavigationFile,
      [
        "export function notFound() {",
        '  throw new Error("__NEXT_NOT_FOUND__");',
        "}",
      ].join("\n"),
    ),
    writeFile(
      shareContractFile,
      [
        "export class ShareRoastContractError extends Error {}",
        "const schemaKeys = ['description', 'languageLabel', 'lineCount', 'score', 'shareSlug', 'verdict', 'verdictQuote'];",
        "export const shareRoastContractSchema = {",
        "  safeParse(value) {",
        "    if (!value || typeof value !== 'object') {",
        "      return { success: false, error: new Error('invalid share roast') };",
        "    }",
        "    for (const key of schemaKeys) {",
        "      if (!(key in value)) {",
        "        return { success: false, error: new Error('invalid share roast') };",
        "      }",
        "    }",
        "    if (typeof value.description !== 'string' || typeof value.languageLabel !== 'string' || typeof value.shareSlug !== 'string' || typeof value.verdict !== 'string' || typeof value.verdictQuote !== 'string' || typeof value.lineCount !== 'number' || typeof value.score !== 'number') {",
        "      return { success: false, error: new Error('invalid share roast') };",
        "    }",
        "    return { success: true, data: value };",
        "  },",
        "};",
        "export async function resolveSharedRoastBySlug(shareSlug) {",
        "  globalThis.__TEST_SHARE_OG_LOOKUP__.calls.push(shareSlug);",
        "  if (globalThis.__TEST_SHARE_OG_LOOKUP__.errorKind === 'malformed') {",
        "    throw new ShareRoastContractError('invalid share roast');",
        "  }",
        "  if (globalThis.__TEST_SHARE_OG_LOOKUP__.errorKind === 'unexpected') {",
        "    throw new Error('unexpected share failure');",
        "  }",
        "  return globalThis.__TEST_SHARE_OG_LOOKUP__.roast ?? null;",
        "}",
      ].join("\n"),
    ),
    writeFile(
      takumiFile,
      [
        "export default class ImageResponse {",
        "  constructor(element, options = {}) {",
        "    this.element = element;",
        "    this.options = options;",
        "  }",
        "}",
      ].join("\n"),
    ),
  ]);

  const cardSource = await readFile(cardFile, "utf8");
  const compiledCard = ts.transpileModule(cardSource, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: cardFile,
  }).outputText;

  await writeFile(ogCardModuleFile, compiledCard);

  const routeSource = await readFile(routeFile, "utf8");
  const compiledRoute = ts.transpileModule(
    rewriteImports(routeSource, {
      "@/components/roast-share/og-card": pathToFileURL(ogCardModuleFile).href,
      "@/features/roast/share/share-contract":
        pathToFileURL(shareContractFile).href,
      "@takumi-rs/image-response": pathToFileURL(takumiFile).href,
      "next/navigation": pathToFileURL(nextNavigationFile).href,
    }),
    {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
      fileName: routeFile,
    },
  ).outputText;

  await writeFile(routeModuleFile, compiledRoute);

  const module = await import(
    `${pathToFileURL(routeModuleFile).href}?t=${Date.now()}`
  );

  return {
    calls: globalThis.__TEST_SHARE_OG_LOOKUP__.calls,
    cleanup: async () => {
      delete globalThis.__TEST_SHARE_OG_LOOKUP__;
      await rm(tempDir, { force: true, recursive: true });
    },
    module: module as {
      default: (props: { params: Promise<{ slug: string }> }) => Promise<{
        element: unknown;
        options: { height: number; width: number };
      }>;
    },
  };
}

test("share OG route uses Takumi ImageResponse instead of next/og", async () => {
  const source = await readFile(routeFile, "utf8");

  assert.match(source, /@takumi-rs\/image-response/);
  assert.doesNotMatch(source, /from "next\/og"/);
});

test("share OG route calls notFound for an unknown slug", async () => {
  const { calls, cleanup, module } = await loadOgRouteModule(null);

  try {
    await assert.rejects(
      () =>
        module.default({ params: Promise.resolve({ slug: "missing-share" }) }),
      /__NEXT_NOT_FOUND__/,
    );
    assert.deepEqual(calls, ["missing-share"]);
  } finally {
    await cleanup();
  }
});

test("share OG route renders the core roast regions into the Takumi card", async () => {
  const roast = {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 128,
    score: 7.2,
    shareSlug: "share-fixed",
    verdict: "solid",
    verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
  } satisfies SharedRoastRecord;
  const { cleanup, module } = await loadOgRouteModule(roast);

  try {
    const response = await module.default({
      params: Promise.resolve({ slug: "share-fixed" }),
    });
    const text = renderNodeToText(response.element).replace(/\s+/g, " ").trim();

    assert.equal(response.options.width, 1200);
    assert.equal(response.options.height, 630);
    assert.match(text, /devroast/i);
    assert.match(text, /72\s*\/\s*10/);
    assert.match(text, /solid/i);
    assert.match(text, /\u00b7/);
    assert.match(text, /lang:\s*typescript/i);
    assert.match(text, /128 lines/i);
    assert.match(text, /avoidable embarrassment/i);
    assert.doesNotMatch(text, /public share/i);
    assert.doesNotMatch(text, /verdict/i);
  } finally {
    await cleanup();
  }
});

test("share OG route falls back to a safe minimal card for malformed share data", async () => {
  const { cleanup, module } = await loadOgRouteModule(null, "malformed");

  try {
    const response = await module.default({
      params: Promise.resolve({ slug: "share-fixed" }),
    });
    const text = renderNodeToText(response.element).replace(/\s+/g, " ").trim();

    assert.match(text, /devroast/i);
    assert.match(text, /share snapshot/i);
    assert.match(text, /score unavailable/i);
    assert.match(text, /public roast snapshot/i);
  } finally {
    await cleanup();
  }
});

test("share OG route rethrows unexpected resolver failures", async () => {
  const { cleanup, module } = await loadOgRouteModule(null, "unexpected");

  try {
    await assert.rejects(
      () =>
        module.default({ params: Promise.resolve({ slug: "share-fixed" }) }),
      /unexpected share failure/,
    );
  } finally {
    await cleanup();
  }
});
