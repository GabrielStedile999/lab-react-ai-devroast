import assert from "node:assert/strict";
import test from "node:test";

import { createHeroCodeInputSubmitHandler } from "./hero-code-input";

test("hero code input submits createRoast payload and navigates to the roast route", async () => {
  const mutationCalls: unknown[] = [];
  const pushedRoutes: string[] = [];

  const handleSubmit = createHeroCodeInputSubmitHandler({
    code: 'console.log("hello")',
    createRoast: {
      mutateAsync: async (input) => {
        mutationCalls.push(input);
        return { routeId: "route-123" };
      },
    },
    effectiveLanguage: "typescript",
    isRoastModeEnabled: true,
    router: {
      push: (route) => {
        pushedRoutes.push(route);
      },
    },
  });

  await handleSubmit();

  assert.deepEqual(mutationCalls, [
    {
      language: "typescript",
      mode: "full_roast",
      sourceCode: 'console.log("hello")',
    },
  ]);
  assert.deepEqual(pushedRoutes, ["/roast/route-123"]);
});
