import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

test("home metrics moves to a dedicated cached server wrapper and leaves the presenter client-only", async () => {
  const serverFile = new URL("./home-metrics-server.tsx", import.meta.url);
  const metricsFile = new URL("./home-metrics.tsx", import.meta.url);
  const pageFile = new URL("./home-page.tsx", import.meta.url);

  const [serverSource, metricsSource, pageSource] = await Promise.all([
    readFile(serverFile, "utf8"),
    readFile(metricsFile, "utf8"),
    readFile(pageFile, "utf8"),
  ]);

  const serverModule = ts.createSourceFile(
    serverFile.pathname,
    serverSource,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  let hasDedicatedCacheBoundary = false;
  let rendersClientMetricsWithPlainProps = false;

  const visitServer = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.body) {
      const statements = node.body.statements;
      const hasUseCacheDirective = statements.some(
        (statement) =>
          ts.isExpressionStatement(statement) &&
          ts.isStringLiteral(statement.expression) &&
          statement.expression.text === "use cache",
      );
      const hasOneHourCacheLife = statements.some(
        (statement) =>
          ts.isExpressionStatement(statement) &&
          ts.isCallExpression(statement.expression) &&
          ts.isIdentifier(statement.expression.expression) &&
          statement.expression.expression.text === "cacheLife" &&
          statement.expression.arguments.length === 1 &&
          ts.isStringLiteral(statement.expression.arguments[0]) &&
          statement.expression.arguments[0].text === "hours",
      );
      const readsHomeMetrics = statements.some(
        (statement) =>
          ts.isReturnStatement(statement) &&
          statement.expression !== undefined &&
          ts.isCallExpression(statement.expression) &&
          ts.isPropertyAccessExpression(statement.expression.expression) &&
          ts.isPropertyAccessExpression(
            statement.expression.expression.expression,
          ) &&
          ts.isIdentifier(
            statement.expression.expression.expression.expression,
          ) &&
          statement.expression.expression.expression.expression.text ===
            "caller" &&
          statement.expression.expression.expression.name.text === "home" &&
          statement.expression.expression.name.text === "getMetrics",
      );

      if (hasUseCacheDirective && hasOneHourCacheLife && readsHomeMetrics) {
        hasDedicatedCacheBoundary = true;
      }

      if (node.name?.text === "HomeMetricsServer") {
        let rendersHomeMetrics = false;

        const inspectBody = (child: ts.Node) => {
          if (
            ts.isJsxSelfClosingElement(child) &&
            child.tagName.getText(serverModule) === "HomeMetrics"
          ) {
            const propNames = new Set(
              child.attributes.properties
                .filter(ts.isJsxAttribute)
                .map((attribute) => attribute.name.getText(serverModule)),
            );

            rendersHomeMetrics =
              propNames.has("averageScore") && propNames.has("totalRoasts");
          }

          ts.forEachChild(child, inspectBody);
        };

        inspectBody(node.body);
        rendersClientMetricsWithPlainProps = rendersHomeMetrics;
      }
    }

    ts.forEachChild(node, visitServer);
  };

  visitServer(serverModule);

  assert.equal(hasDedicatedCacheBoundary, true);
  assert.equal(rendersClientMetricsWithPlainProps, true);
  assert.equal(metricsSource.includes("useSuspenseQuery"), false);
  assert.equal(metricsSource.includes("useTRPC"), false);
  assert.equal(pageSource.includes("prefetch(trpc.home.getMetrics"), false);
  assert.equal(pageSource.includes("HydrateClient"), false);
});
