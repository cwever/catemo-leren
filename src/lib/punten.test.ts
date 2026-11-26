import { describe, expect, it } from "vitest";
import {
  DAGPLAFOND,
  actieveWeekMijlpaal,
  boek,
  isoWeek,
  planBoekingen,
  type BestaandeBoeking,
  type Boeking,
  type BoekStore,
  type Mijlpaal,
} from "./punten";

const NU = new Date("2026-11-26T10:00:00Z");

const mijlpaal = (sleutel: string, punten = 10, status: Mijlpaal["status"] = "completed"): Mijlpaal => ({
  regel: "stap",
  sleutel,
  punten,
  status,
});

/** Kleine in-memory opslag met dezelfde unieke sleutel als de database (sub, regel, sleutel). */
function geheugenStore() {
  const rijen: (BestaandeBoeking & { sub: string })[] = [];
  const store: BoekStore = {
    metSlot: (sub, werk) =>
      werk({
        async bestaande(s) {
          return rijen.filter((r) => r.sub === s);
        },
        async voegToe(s, nieuw, nu) {
          const echt: Boeking[] = [];
          for (const r of nieuw) {
            const dubbel = rijen.some((x) => x.sub === s && x.regel === r.regel && x.sleutel === r.sleutel);
            if (dubbel) continue; // onConflictDoNothing
            rijen.push({ ...r, sub: s, geboektOp: nu });
            echt.push(r);
          }
          return echt;
        },
      }),
  };
  return { store, rijen };
}

describe("planBoekingen", () => {
  it("boekt een voltooide mijlpaal één keer, ook als hij twee keer binnenkomt", () => {
    const p = planBoekingen([mijlpaal("a"), mijlpaal("a")], [], NU);
    expect(p.invoegen).toEqual([{ regel: "stap", sleutel: "a", punten: 10 }]);
  });

  it("boekt niets voor een mijlpaal die al geboekt is", () => {
    const bestaand: BestaandeBoeking[] = [{ regel: "stap", sleutel: "a", punten: 10, geboektOp: new Date("2026-11-01T00:00:00Z") }];
    expect(planBoekingen([mijlpaal("a")], bestaand, NU).invoegen).toEqual([]);
  });

  it.each(["started", "failed", "abandoned"] as const)("geeft 0 punten bij status %s", (status) => {
    expect(planBoekingen([mijlpaal("a", 10, status)], [], NU).invoegen).toEqual([]);
  });

  it.each([0, -5, 1.5, Number.NaN])("weigert punten die niet > 0 en geheel zijn (%s)", (punten) => {
    expect(planBoekingen([mijlpaal("a", punten)], [], NU).invoegen).toEqual([]);
  });

  it("past het dagplafond toe op wat er vandaag al geboekt is", () => {
    const vandaag = new Date("2026-11-26T08:00:00Z");
    const bestaand: BestaandeBoeking[] = [{ regel: "stap", sleutel: "x", punten: DAGPLAFOND - 15, geboektOp: vandaag }];
    const p = planBoekingen([mijlpaal("a", 10), mijlpaal("b", 10), mijlpaal("c", 5)], bestaand, NU);
    expect(p.invoegen.map((b) => b.sleutel)).toEqual(["a", "c"]);
    expect(p.teLaat.map((b) => b.sleutel)).toEqual(["b"]);
  });

  it("telt boekingen van gisteren niet mee voor het plafond van vandaag", () => {
    const gisteren: BestaandeBoeking[] = [{ regel: "stap", sleutel: "x", punten: DAGPLAFOND, geboektOp: new Date("2026-11-25T22:00:00Z") }]; // 23:00 in Amsterdam, nog de 25e
    expect(planBoekingen([mijlpaal("a", 10)], gisteren, NU).invoegen).toHaveLength(1);
  });

  it("boekt nooit meer dan het plafond in één keer", () => {
    const veel = Array.from({ length: 20 }, (_, i) => mijlpaal(`m${i}`, 30));
    const totaal = planBoekingen(veel, [], NU).invoegen.reduce((s, b) => s + b.punten, 0);
    expect(totaal).toBeLessThanOrEqual(DAGPLAFOND);
  });

  it("geeft een actieve week hoogstens één keer punten per ISO-week", () => {
    const maandag = actieveWeekMijlpaal(new Date("2026-11-23T09:00:00Z"));
    const vrijdag = actieveWeekMijlpaal(new Date("2026-11-27T09:00:00Z"));
    expect(maandag.sleutel).toBe(vrijdag.sleutel);
    expect(planBoekingen([maandag, vrijdag], [], NU).invoegen).toHaveLength(1);

    const volgende = actieveWeekMijlpaal(new Date("2026-11-30T09:00:00Z"));
    expect(volgende.sleutel).not.toBe(maandag.sleutel);
    expect(planBoekingen([maandag, volgende], [], NU).invoegen).toHaveLength(2);
  });

  it("weigert een actieve week met een sleutel die geen ISO-week is", () => {
    const fout: Mijlpaal = { regel: "actieve_week", sleutel: "2026-11-26", punten: 5, status: "completed" };
    expect(planBoekingen([fout], [], NU).invoegen).toEqual([]);
  });
});

describe("isoWeek", () => {
  it("rekent de ISO-week uit, ook rond de jaarwisseling", () => {
    expect(isoWeek(new Date("2026-11-26T12:00:00Z"))).toBe("2026-W48");
    expect(isoWeek(new Date("2026-01-01T12:00:00Z"))).toBe("2026-W01");
    expect(isoWeek(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
    expect(isoWeek(new Date("2024-12-30T12:00:00Z"))).toBe("2025-W01");
  });
});

describe("boek", () => {
  it("een dubbele boeking voegt niets toe", async () => {
    const { store, rijen } = geheugenStore();
    const eerste = await boek(store, "u1", [mijlpaal("a")], NU);
    const tweede = await boek(store, "u1", [mijlpaal("a")], new Date("2026-11-27T10:00:00Z"));
    expect(eerste).toHaveLength(1);
    expect(tweede).toEqual([]);
    expect(rijen).toHaveLength(1);
  });

  it("dezelfde mijlpaal telt wel voor een andere deelnemer", async () => {
    const { store, rijen } = geheugenStore();
    await boek(store, "u1", [mijlpaal("a")], NU);
    await boek(store, "u2", [mijlpaal("a")], NU);
    expect(rijen).toHaveLength(2);
  });

  it("het dagplafond geldt over meerdere aanroepen", async () => {
    const { store, rijen } = geheugenStore();
    await boek(store, "u1", [mijlpaal("a", 60)], NU);
    await boek(store, "u1", [mijlpaal("b", 60)], NU);
    expect(rijen.map((r) => r.sleutel)).toEqual(["a"]);
  });
});

describe("dagplafond per Nederlandse kalenderdag", () => {
  it("23:59 en 00:01 Amsterdamse tijd zijn twee dagen", () => {
    // Winter: UTC+1. 22:59Z = 23:59 in Amsterdam, 23:01Z = 00:01 de volgende dag.
    const gisteren = new Date("2026-01-10T22:59:00Z");
    const nu = new Date("2026-01-10T23:01:00Z");
    const bestaand: BestaandeBoeking[] = [{ regel: "stap", sleutel: "x", punten: DAGPLAFOND, geboektOp: gisteren }];
    expect(planBoekingen([mijlpaal("a", 10)], bestaand, nu).invoegen).toHaveLength(1);
  });

  it("dezelfde Amsterdamse dag telt mee, ook als de UTC-datum verschilt", () => {
    // 23:30Z op de 10e en 00:30Z op de 11e vallen allebei op de 11e in Amsterdam.
    const eerder = new Date("2026-01-10T23:30:00Z");
    const nu = new Date("2026-01-11T00:30:00Z");
    const bestaand: BestaandeBoeking[] = [{ regel: "stap", sleutel: "x", punten: DAGPLAFOND, geboektOp: eerder }];
    expect(planBoekingen([mijlpaal("a", 10)], bestaand, nu).invoegen).toEqual([]);
  });
});

describe("mijlpaal groter dan het dagplafond", () => {
  it("is een fout in de regeldefinitie, geen stille overslag", () => {
    expect(() => planBoekingen([mijlpaal("te-groot", DAGPLAFOND + 1)], [], NU)).toThrow(/dagplafond/);
  });

  it("precies het plafond mag wel", () => {
    expect(planBoekingen([mijlpaal("vol", DAGPLAFOND)], [], NU).invoegen).toHaveLength(1);
  });
});
