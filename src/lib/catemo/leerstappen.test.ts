import { describe, expect, it, vi } from "vitest";
import { haalLeerstappen, stapGedaan } from "./leerstappen";

const ok = (body: unknown, status = 200) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
const opties = (fetchImpl: typeof fetch) => ({ baseUrl: "https://api.example.test", fetchImpl });

describe("haalLeerstappen", () => {
  const goed = { stappen: [{ stap: "mission_create", eerste_keer: "2026-11-20", actieve_weken: ["2026-W47"] }] };

  it("stuurt het token van de gebruiker mee en geeft het contract terug", async () => {
    const f = ok(goed);
    expect(await haalLeerstappen("tok", opties(f))).toEqual(goed);
    expect(f).toHaveBeenCalledWith("https://api.example.test/api/ui/mijn-leerstappen", {
      headers: { Authorization: "Bearer tok" },
    });
  });

  it("geeft null als het endpoint er nog niet is (404), faalt of een andere vorm heeft", async () => {
    expect(await haalLeerstappen("tok", opties(ok({}, 404)))).toBeNull();
    expect(await haalLeerstappen("tok", opties(ok({ stappen: [{ stap: 1 }] })))).toBeNull();
    expect(await haalLeerstappen("tok", opties(ok("tekst")))).toBeNull();
    expect(await haalLeerstappen("tok", opties(vi.fn().mockRejectedValue(new Error("netwerk"))))).toBeNull();
    expect(await haalLeerstappen("tok", { fetchImpl: ok(goed) })).toBeNull();
  });
});

describe("stapGedaan", () => {
  it("is waar zodra er een eerste datum is", () => {
    const l = {
      stappen: [
        { stap: "a", eerste_keer: "2026-11-20", actieve_weken: [] },
        { stap: "b", eerste_keer: null, actieve_weken: [] },
      ],
    };
    expect(stapGedaan(l, "a")).toBe(true);
    expect(stapGedaan(l, "b")).toBe(false);
    expect(stapGedaan(l, "c")).toBe(false);
  });
});
