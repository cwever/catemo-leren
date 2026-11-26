import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "./middleware";

afterEach(() => vi.unstubAllEnvs());

const verzoek = (pad: string) => new NextRequest(`http://localhost:3000${pad}`);

describe("feature flag LEREN_AAN", () => {
  it.each(["/", "/modules/eerste-vraag", "/api/overzicht", "/_next/static/x.js"])(
    "geeft 404 voor %s als LEREN_AAN niet gezet is",
    (pad) => {
      vi.stubEnv("LEREN_AAN", "");
      expect(middleware(verzoek(pad)).status).toBe(404);
    },
  );

  it.each(["0", "true", "yes", " 1"])("geeft 404 bij LEREN_AAN=%j (alleen exact 1 zet de app aan)", (waarde) => {
    vi.stubEnv("LEREN_AAN", waarde);
    expect(middleware(verzoek("/")).status).toBe(404);
  });

  it("laat het verzoek door als LEREN_AAN=1", () => {
    vi.stubEnv("LEREN_AAN", "1");
    const res = middleware(verzoek("/"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});
