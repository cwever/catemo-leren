import { describe, expect, it, vi } from "vitest";
import { fetchBearerToken } from "./token";

describe("fetchBearerToken", () => {
  it("haalt het token met de sessiecookie op", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ token: "abc" }), { status: 200 }));
    expect(await fetchBearerToken("https://auth.example.test", f)).toBe("abc");
    expect(f).toHaveBeenCalledWith("https://auth.example.test/api/auth/token", { credentials: "include" });
  });

  it("geeft null bij 401, een onbruikbaar antwoord, een netwerkfout of zonder URL", async () => {
    const f401 = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    expect(await fetchBearerToken("https://a.test", f401)).toBeNull();
    const fLeeg = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await fetchBearerToken("https://a.test", fLeeg)).toBeNull();
    const fKapot = vi.fn().mockRejectedValue(new Error("netwerk"));
    expect(await fetchBearerToken("https://a.test", fKapot)).toBeNull();
    expect(await fetchBearerToken(undefined, f401)).toBeNull();
  });
});
