import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

// Vangrails uit ADR-0065: de leeromgeving raakt geld, gebruiksmeting en het Catemo-schema nooit aan.

const hier = dirname(fileURLToPath(import.meta.url));
const lerenRoot = join(hier, "..");
const DIT_BESTAND = join(hier, "guards.test.ts");

function bestanden(dir: string): string[] {
  return readdirSync(dir).flatMap((naam) => {
    const pad = join(dir, naam);
    return statSync(pad).isDirectory() ? bestanden(pad) : [pad];
  });
}

const scan = [...bestanden(join(lerenRoot, "src")), ...bestanden(join(lerenRoot, "drizzle"))].filter(
  (p) => p !== DIT_BESTAND,
);

const VERBODEN: [string, RegExp][] = [
  ["credit_ledger", /credit_ledger/i],
  ["usage_event", /usage_event/i],
  ["UsageEvent", /usageevent/i],
  ["credit", /credit/i],
  ['schema "v21"', /["'`]v21["'`]/i],
  ["schema v21.", /\bv21\./i],
  ["metering", /metering/i],
];

const IMPORT_RE = /(?:import|export)[^"'`;]*?from\s*["'`]([^"'`]+)["'`]|import\s*\(\s*["'`]([^"'`]+)["'`]|require\s*\(\s*["'`]([^"'`]+)["'`]/g;

function importPaden(tekst: string): string[] {
  return [...tekst.matchAll(IMPORT_RE)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");
}

describe("vangrails", () => {
  it("scant een zinvolle set bestanden", () => {
    expect(scan.length).toBeGreaterThan(10);
  });

  it.each(VERBODEN)("geen verwijzing naar %s in leren/src en leren/drizzle", (_naam, re) => {
    const treffers = scan.filter((p) => re.test(readFileSync(p, "utf8"))).map((p) => relative(lerenRoot, p));
    expect(treffers).toEqual([]);
  });

  it("importeert niets met metering of v21 in het pad", () => {
    const code = scan.filter((p) => /\.(ts|tsx|mts|js|mjs)$/.test(p));
    const paden = code.flatMap((p) => importPaden(readFileSync(p, "utf8")).map((imp) => ({ bestand: relative(lerenRoot, p), imp })));
    expect(paden.length).toBeGreaterThan(10);
    expect(paden.filter((r) => /metering|v21/i.test(r.imp))).toEqual([]);
  });

  it("de importcontrole herkent een verboden pad", () => {
    expect(importPaden('import { boek } from "../../app/v21/metering";')).toEqual(["../../app/v21/metering"]);
  });

  it("geen kolom met e-mail of naam in het schema", () => {
    const kolommen = Object.values(schema)
      .filter((t) => typeof t === "object" && t !== null && Symbol.for("drizzle:IsDrizzleTable") in t)
      .flatMap((t) => getTableConfig(t as Parameters<typeof getTableConfig>[0]).columns.map((c) => c.name));
    expect(kolommen.length).toBeGreaterThan(10);
    expect(kolommen.filter((k) => /e?-?mail|name|naam/i.test(k))).toEqual([]);
  });

  it("geen kolom met e-mail of naam in de gegenereerde SQL", () => {
    const sql = scan.filter((p) => p.endsWith(".sql")).map((p) => readFileSync(p, "utf8")).join("\n");
    expect(sql).toContain("punten_boeking");
    expect(sql).not.toMatch(/"[a-z_]*(e-?mail|name|naam)[a-z_]*"\s+(text|varchar)/i);
  });

  it("punten_boeking heeft de unieke sleutel en de positief-controle", () => {
    const cfg = getTableConfig(schema.puntenBoeking);
    const uniek = cfg.uniqueConstraints.find((u) => u.columns.map((c) => c.name).join(",") === "sub,regel,sleutel");
    expect(uniek).toBeDefined();
    expect(cfg.checks.length).toBe(1);
  });
});
