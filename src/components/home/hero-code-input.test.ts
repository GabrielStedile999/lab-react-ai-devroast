import assert from "node:assert/strict";
import test from "node:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, unstable_localLink } from "@trpc/client";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";

import { roastGenerationInputSchema } from "@/features/roast/server";
import { appRouter } from "@/lib/app-router";
import { TRPCProvider } from "@/trpc/client";
import { baseProcedure, createTRPCRouter } from "@/trpc/init";
import type { AppRouter } from "@/trpc/routers/_app";

function dispatchClick(element: Element) {
  element.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    }),
  );
}

function dispatchInput(element: HTMLSelectElement, value: string) {
  const prototype = Object.getPrototypeOf(element) as {
    value?: { set?: (targetValue: string) => void };
  };
  const valueSetter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;

  valueSetter?.call(element, value);
  element.dispatchEvent(new window.Event("input", { bubbles: true }));
  element.dispatchEvent(new window.Event("change", { bubbles: true }));
}

test("HeroCodeInput submits the selected payload and navigates to the created roast route", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost",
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
  globalThis.HTMLSelectElement = dom.window.HTMLSelectElement;
  globalThis.HTMLTextAreaElement = dom.window.HTMLTextAreaElement;
  globalThis.Node = dom.window.Node;
  globalThis.PointerEvent =
    dom.window.PointerEvent ??
    (dom.window.MouseEvent as typeof globalThis.PointerEvent);
  (
    globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.requestAnimationFrame = (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  };
  globalThis.cancelAnimationFrame = () => undefined;
  window.setTimeout = (() => 0) as unknown as typeof window.setTimeout;
  window.clearTimeout = (() =>
    undefined) as unknown as typeof window.clearTimeout;

  const mutationCalls: unknown[] = [];
  const pushedRoutes: string[] = [];
  const queryClient = new QueryClient();
  const router = {
    back: () => undefined,
    forward: () => undefined,
    hmrRefresh: () => undefined,
    prefetch: async () => undefined,
    push: (route: string) => {
      pushedRoutes.push(route);
    },
    refresh: () => undefined,
    replace: () => undefined,
  };
  const testRouter = createTRPCRouter({
    roastReports: createTRPCRouter({
      createRoast: baseProcedure
        .input(roastGenerationInputSchema)
        .mutation(async ({ input }) => {
          mutationCalls.push(input);
          return { routeId: "route-123" };
        }),
    }),
  });
  const trpcClient = createTRPCClient<AppRouter>({
    links: [
      unstable_localLink({
        createContext: async () => ({}),
        router: testRouter as unknown as AppRouter,
      }),
    ],
  });
  const TRPCProviderComponent = TRPCProvider as unknown as (props: {
    children?: React.ReactNode;
    queryClient: QueryClient;
    trpcClient: typeof trpcClient;
  }) => React.ReactNode;

  const originalUseRouter = appRouter.useRouter;
  appRouter.useRouter = () => router;

  const { HeroCodeInput } = await import("./hero-code-input");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(
          TRPCProviderComponent,
          { queryClient, trpcClient },
          createElement(HeroCodeInput),
        ),
      ),
    );
  });

  const textarea = container.querySelector("textarea");
  const languageSelect = container.querySelector("select");
  const switchButton = container.querySelector('[role="switch"]');
  const submitButton = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.includes("$ roast_my_code"),
  );

  assert.ok(textarea instanceof HTMLTextAreaElement);
  assert.ok(languageSelect instanceof HTMLSelectElement);
  assert.ok(switchButton instanceof HTMLButtonElement);
  assert.ok(submitButton instanceof HTMLButtonElement);

  await act(async () => {
    dispatchInput(languageSelect, "typescript");
    dispatchClick(switchButton);
  });

  await act(async () => {
    dispatchClick(submitButton);
  });

  assert.deepEqual(mutationCalls, [
    {
      language: "typescript",
      mode: "honest",
      sourceCode: textarea.value,
    },
  ]);
  assert.deepEqual(pushedRoutes, ["/roast/route-123"]);

  await act(async () => {
    root.unmount();
  });
  appRouter.useRouter = originalUseRouter;
  queryClient.clear();
  dom.window.close();
});
