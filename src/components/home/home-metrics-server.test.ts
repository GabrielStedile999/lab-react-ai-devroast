import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

function createModule(fileName: string, source: string) {
  return ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}

function findFunction(module: ts.SourceFile, name: string) {
  return module.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === name,
  );
}

function visit(node: ts.Node, callback: (current: ts.Node) => void) {
  callback(node);
  ts.forEachChild(node, (child) => visit(child, callback));
}

function hasUseCacheDirective(fn: ts.FunctionDeclaration) {
  return fn.body?.statements.some(
    (statement) =>
      ts.isExpressionStatement(statement) &&
      ts.isStringLiteral(statement.expression) &&
      statement.expression.text === "use cache",
  );
}

function hasCall(
  fn: ts.FunctionDeclaration,
  matcher: (call: ts.CallExpression) => boolean,
) {
  let found = false;

  visit(fn, (node) => {
    if (found || !ts.isCallExpression(node)) {
      return;
    }

    found = matcher(node);
  });

  return found;
}

function isIdentifier(node: ts.Node | undefined, text: string) {
  return node !== undefined && ts.isIdentifier(node) && node.text === text;
}

function isPropertyAccessChain(node: ts.Node, parts: string[]): boolean {
  if (parts.length === 1) {
    return isIdentifier(node, parts[0]);
  }

  if (!ts.isPropertyAccessExpression(node)) {
    return false;
  }

  return (
    node.name.text === parts.at(-1) &&
    isPropertyAccessChain(node.expression, parts.slice(0, -1))
  );
}

function getJsxTagName(node: ts.JsxSelfClosingElement | ts.JsxOpeningElement) {
  return node.tagName.getText();
}

function hasJsxAttribute(
  node: ts.JsxSelfClosingElement | ts.JsxOpeningElement,
  name: string,
) {
  return node.attributes.properties.some(
    (property) =>
      ts.isJsxAttribute(property) && property.name.getText() === name,
  );
}

function rendersSelfClosingTag(
  fn: ts.FunctionDeclaration,
  tagName: string,
  requiredProps: string[] = [],
) {
  let found = false;

  visit(fn, (node) => {
    if (found || !ts.isJsxSelfClosingElement(node)) {
      return;
    }

    found =
      getJsxTagName(node) === tagName &&
      requiredProps.every((prop) => hasJsxAttribute(node, prop));
  });

  return found;
}

function suspenseRendersTagWithFallback(
  fn: ts.FunctionDeclaration,
  childTagName: string,
  fallbackTagName: string,
) {
  let found = false;

  visit(fn, (node) => {
    if (found || !ts.isJsxElement(node)) {
      return;
    }

    if (getJsxTagName(node.openingElement) !== "Suspense") {
      return;
    }

    const hasFallback = node.openingElement.attributes.properties.some(
      (property) => {
        if (
          !ts.isJsxAttribute(property) ||
          property.name.getText() !== "fallback"
        ) {
          return false;
        }

        const initializer = property.initializer;
        if (!initializer || !ts.isJsxExpression(initializer)) {
          return false;
        }

        const expression = initializer.expression;
        return (
          expression !== undefined &&
          ts.isJsxSelfClosingElement(expression) &&
          getJsxTagName(expression) === fallbackTagName
        );
      },
    );

    const hasChild = node.children.some(
      (child) =>
        ts.isJsxSelfClosingElement(child) &&
        getJsxTagName(child) === childTagName,
    );

    found = hasFallback && hasChild;
  });

  return found;
}

test("home metrics keeps a cached server wrapper and a client-only presenter", async () => {
  const serverFile = new URL("./home-metrics-server.tsx", import.meta.url);
  const metricsFile = new URL("./home-metrics.tsx", import.meta.url);
  const pageFile = new URL("./home-page.tsx", import.meta.url);

  const [serverSource, metricsSource, pageSource] = await Promise.all([
    readFile(serverFile, "utf8"),
    readFile(metricsFile, "utf8"),
    readFile(pageFile, "utf8"),
  ]);

  const serverModule = createModule(serverFile.pathname, serverSource);
  const pageModule = createModule(pageFile.pathname, pageSource);
  const dataLoader = findFunction(serverModule, "getHomeMetricsData");
  const homeMetricsServer = findFunction(serverModule, "HomeMetricsServer");
  const homePage = findFunction(pageModule, "HomePage");

  assert.ok(dataLoader);
  assert.ok(homeMetricsServer);
  assert.ok(homePage);

  assert.equal(hasUseCacheDirective(dataLoader), true);
  assert.equal(
    hasCall(
      dataLoader,
      (call) =>
        isIdentifier(call.expression, "cacheLife") &&
        call.arguments.length === 1 &&
        ts.isStringLiteral(call.arguments[0]) &&
        call.arguments[0].text === "hours",
    ),
    true,
  );
  assert.equal(
    hasCall(dataLoader, (call) =>
      isPropertyAccessChain(call.expression, ["caller", "home", "getMetrics"]),
    ),
    true,
  );
  assert.equal(
    rendersSelfClosingTag(homeMetricsServer, "HomeMetrics", [
      "averageScore",
      "totalRoasts",
    ]),
    true,
  );
  assert.equal(metricsSource.includes("useSuspenseQuery"), false);
  assert.equal(metricsSource.includes("useTRPC"), false);
  assert.equal(pageSource.includes("prefetch(trpc.home.getMetrics"), false);
  assert.equal(pageSource.includes("HydrateClient"), false);
  assert.equal(
    suspenseRendersTagWithFallback(
      homePage,
      "HomeMetricsServer",
      "HomeMetricsSkeleton",
    ),
    true,
  );
});
