import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";

const roastResultPageFile = path.resolve(
  process.cwd(),
  "src/components/roast-result/page.tsx",
);

function dispatchClick(element: Element) {
  element.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    }),
  );
}

function setupDom(url = "https://devroast.app/roast/route-fixed") {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url,
  });

  globalThis.window = dom.window as unknown as typeof globalThis.window &
    Window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.HTMLButtonElement = dom.window.HTMLButtonElement;
  globalThis.HTMLInputElement = dom.window.HTMLInputElement;
  globalThis.Node = dom.window.Node;
  globalThis.MouseEvent = dom.window.MouseEvent;
  Object.defineProperty(dom.window.HTMLElement.prototype, "attachEvent", {
    configurable: true,
    value: () => undefined,
  });
  (
    globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;

  return dom;
}

test("RoastResultPage renders an active share action wired to the public share slug", async () => {
  const source = await readFile(roastResultPageFile, "utf8");

  assert.match(source, /ShareRoastAction/);
  assert.match(source, /shareSlug=\{roast\.shareSlug\}/);
  assert.doesNotMatch(source, /aria-disabled=\{true\}/);
  assert.doesNotMatch(source, /cursor-not-allowed/);
});

test("ShareRoastAction copies the full public share URL and shows success feedback", async () => {
  const dom = setupDom();
  const clipboardWrites: string[] = [];

  Object.defineProperty(globalThis.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (value: string) => {
        clipboardWrites.push(value);
      },
    },
  });

  const { ShareRoastAction } = await import("./share-roast-action");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        createElement(ShareRoastAction, { shareSlug: "share-fixed" }),
      );
    });

    const button = Array.from(container.querySelectorAll("button")).find(
      (candidate) => candidate.textContent?.includes("$ share_roast"),
    );

    assert.ok(button instanceof HTMLButtonElement);

    await act(async () => {
      dispatchClick(button);
    });

    assert.deepEqual(clipboardWrites, [
      "https://devroast.app/share/share-fixed",
    ]);
    assert.match(container.textContent ?? "", /link_copied/);
    assert.equal(container.querySelector("input"), null);
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.window.close();
  }
});

test("ShareRoastAction falls back to a selectable URL when clipboard access is unavailable", async () => {
  const dom = setupDom();
  let selectedValue = "";
  const originalSelect = window.HTMLInputElement.prototype.select;

  window.HTMLInputElement.prototype.select = function select() {
    selectedValue = this.value;
  };

  const { ShareRoastAction } = await import("./share-roast-action");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        createElement(ShareRoastAction, { shareSlug: "share-fixed" }),
      );
    });

    const button = Array.from(container.querySelectorAll("button")).find(
      (candidate) => candidate.textContent?.includes("$ share_roast"),
    );

    assert.ok(button instanceof HTMLButtonElement);

    await act(async () => {
      dispatchClick(button);
    });

    const manualCopyInput = container.querySelector("input");

    assert.ok(manualCopyInput instanceof HTMLInputElement);
    assert.equal(
      manualCopyInput.value,
      "https://devroast.app/share/share-fixed",
    );
    assert.equal(selectedValue, manualCopyInput.value);
    assert.match(container.textContent ?? "", /copy_this_link/);
  } finally {
    window.HTMLInputElement.prototype.select = originalSelect;
    await act(async () => {
      root.unmount();
    });
    dom.window.close();
  }
});
