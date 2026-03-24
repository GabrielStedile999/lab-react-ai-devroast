import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

test("home leaderboard preview keeps a dedicated one-hour cache boundary and reuses the shared renderer", async () => {
  const file = new URL("./home-leaderboard-preview.tsx", import.meta.url);
  const source = await readFile(file, "utf8");
  const module = ts.createSourceFile(
    file.pathname,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  let hasDedicatedCacheBoundary = false;
  let homePreviewUsesSharedRenderer = false;

  const visit = (node: ts.Node) => {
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
      const readsHomePreviewData = statements.some(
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
          statement.expression.expression.name.text === "getLeaderboardPreview",
      );

      if (hasUseCacheDirective && hasOneHourCacheLife && readsHomePreviewData) {
        hasDedicatedCacheBoundary = true;
      }

      if (node.name?.text === "HomeLeaderboardPreview") {
        let rendersSharedPreview = false;
        let rendersSectionDirectly = false;

        const inspectBody = (child: ts.Node) => {
          if (ts.isJsxSelfClosingElement(child)) {
            const tagName = child.tagName.getText(module);

            if (tagName === "LeaderboardPreview") {
              const attributeNames = new Set(
                child.attributes.properties
                  .filter(ts.isJsxAttribute)
                  .map((attribute) => attribute.name.getText(module)),
              );

              rendersSharedPreview =
                attributeNames.has("data") &&
                attributeNames.has("expandableCode");
            }

            if (tagName === "LeaderboardSection") {
              rendersSectionDirectly = true;
            }
          }

          ts.forEachChild(child, inspectBody);
        };

        inspectBody(node.body);
        homePreviewUsesSharedRenderer =
          rendersSharedPreview && !rendersSectionDirectly;
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(module);

  assert.equal(hasDedicatedCacheBoundary, true);
  assert.equal(homePreviewUsesSharedRenderer, true);
});
