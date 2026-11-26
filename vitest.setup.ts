import { afterEach } from "vitest";

// Alleen in de jsdom-tests is er een document om op te ruimen.
afterEach(async () => {
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
