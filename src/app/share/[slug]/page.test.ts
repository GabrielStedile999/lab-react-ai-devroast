import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const routeFile = path.resolve(process.cwd(), "src/app/share/[slug]/page.tsx");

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
  var __TEST_SHARE_ROUTE_LOOKUP__:
    | {
        calls: string[];
        roast: SharedRoastRecord | null;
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

async function loadRouteModule(roast: SharedRoastRecord | null) {
  const tempDir = await mkdtemp(path.join(process.cwd(), ".share-route-test-"));

  globalThis.__TEST_SHARE_ROUTE_LOOKUP__ = {
    calls: [],
    roast,
  };

  const nextNavigationFile = path.join(tempDir, "next-navigation.mjs");
  const publicPageFile = path.join(tempDir, "public-page.mjs");
  const shareContractFile = path.join(tempDir, "share-contract.mjs");
  const routeModuleFile = path.join(tempDir, "page.mjs");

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
      publicPageFile,
      ["export function RoastSharePublicPage() {", "  return null;", "}"].join(
        "\n",
      ),
    ),
    writeFile(
      shareContractFile,
      [
        "const shareCache = new Map();",
        "export async function resolveSharedRoastBySlug(shareSlug) {",
        "  if (!shareCache.has(shareSlug)) {",
        "      globalThis.__TEST_SHARE_ROUTE_LOOKUP__.calls.push(shareSlug);",
        "      shareCache.set(shareSlug, globalThis.__TEST_SHARE_ROUTE_LOOKUP__.roast);",
        "  }",
        "  return shareCache.get(shareSlug) ?? null;",
        "}",
      ].join("\n"),
    ),
  ]);

  const source = await readFile(routeFile, "utf8");
  const compiled = ts.transpileModule(
    rewriteImports(source, {
      "@/components/roast-share/public-page":
        pathToFileURL(publicPageFile).href,
      "@/features/roast/share/share-contract":
        pathToFileURL(shareContractFile).href,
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

  await writeFile(routeModuleFile, compiled);

  const module = await import(
    `${pathToFileURL(routeModuleFile).href}?t=${Date.now()}`
  );

  return {
    calls: globalThis.__TEST_SHARE_ROUTE_LOOKUP__.calls,
    cleanup: async () => {
      delete globalThis.__TEST_SHARE_ROUTE_LOOKUP__;
      await rm(tempDir, { force: true, recursive: true });
    },
    module: module as {
      default: (props: { params: Promise<{ slug: string }> }) => Promise<{
        props: {
          children?: {
            props: { params: Promise<{ slug: string }> };
            type: (props: {
              params: Promise<{ slug: string }>;
            }) => Promise<{ props: { roast: SharedRoastRecord } }>;
          };
        };
        type: symbol | ((props: unknown) => unknown);
      }>;
      generateMetadata: (props: {
        params: Promise<{ slug: string }>;
      }) => Promise<{
        metadataBase?: URL;
        openGraph?: { images?: Array<string | { url: string }> };
        twitter?: { images?: string[] };
      }>;
    },
  };
}

async function resolveRenderedPage(
  module: Awaited<ReturnType<typeof loadRouteModule>>["module"],
  slug: string,
) {
  const page = await module.default({ params: Promise.resolve({ slug }) });

  if (page.type === Symbol.for("react.suspense")) {
    const child = page.props.children;

    assert.ok(child, "expected a Suspense child for the share page content");

    return {
      page,
      rendered: await child.type(child.props),
    };
  }

  return {
    page,
    rendered: page as unknown as { props: { roast: SharedRoastRecord } },
  };
}

test("share route calls notFound for an unknown slug", async () => {
  const { calls, cleanup, module } = await loadRouteModule(null);

  try {
    await assert.rejects(
      () => resolveRenderedPage(module, "missing-share"),
      /__NEXT_NOT_FOUND__/,
    );
    assert.deepEqual(calls, ["missing-share"]);
  } finally {
    await cleanup();
  }
});

test("share route renders the public roast page for a valid slug", async () => {
  const roast = {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "share-fixed",
    verdict: "solid",
    verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
  } satisfies SharedRoastRecord;
  const { calls, cleanup, module } = await loadRouteModule(roast);

  try {
    const { page, rendered } = await resolveRenderedPage(module, "share-fixed");

    assert.equal(page.type, Symbol.for("react.suspense"));
    assert.equal(rendered.props.roast, roast);
    assert.deepEqual(calls, ["share-fixed"]);
  } finally {
    await cleanup();
  }
});

test("share route metadata exposes absolute OG and Twitter images", async () => {
  const previousOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN;
  process.env.NEXT_PUBLIC_APP_ORIGIN = "https://devroast.app";

  const roast = {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "share-fixed",
    verdict: "solid",
    verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
  } satisfies SharedRoastRecord;
  const { cleanup, module } = await loadRouteModule(roast);

  try {
    const metadata = await module.generateMetadata({
      params: Promise.resolve({ slug: "share-fixed" }),
    });

    assert.equal(metadata.metadataBase?.href, "https://devroast.app/");
    assert.deepEqual(metadata.openGraph?.images, [
      "https://devroast.app/share/share-fixed/opengraph-image",
    ]);
    assert.deepEqual(metadata.twitter?.images, [
      "https://devroast.app/share/share-fixed/opengraph-image",
    ]);
  } finally {
    await cleanup();

    if (previousOrigin === undefined) {
      delete process.env.NEXT_PUBLIC_APP_ORIGIN;
    } else {
      process.env.NEXT_PUBLIC_APP_ORIGIN = previousOrigin;
    }
  }
});

test("share route reuses the shared roast lookup across metadata and page rendering", async () => {
  const previousOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN;
  process.env.NEXT_PUBLIC_APP_ORIGIN = "https://devroast.app";

  const roast = {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "share-fixed",
    verdict: "solid",
    verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
  } satisfies SharedRoastRecord;
  const { calls, cleanup, module } = await loadRouteModule(roast);

  try {
    await module.generateMetadata({
      params: Promise.resolve({ slug: "share-fixed" }),
    });
    await resolveRenderedPage(module, "share-fixed");

    assert.deepEqual(calls, ["share-fixed"]);
  } finally {
    await cleanup();

    if (previousOrigin === undefined) {
      delete process.env.NEXT_PUBLIC_APP_ORIGIN;
    } else {
      process.env.NEXT_PUBLIC_APP_ORIGIN = previousOrigin;
    }
  }
});
