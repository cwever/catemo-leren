// Puntregels (ontwerp §2-3): één boeking per mijlpaal, alleen `completed`, plafond per dag,
// actieve week hoogstens één keer per ISO-week. Punten zijn altijd > 0 en nergens tegen in te wisselen.
// Bewust zuiver en zonder database: de planning is testbaar, de opslag zit achter `BoekStore`.

export const DAGPLAFOND = 100;
export const REGEL_ACTIEVE_WEEK = "actieve_week";

export type Status = "started" | "completed" | "failed" | "abandoned";

export interface Mijlpaal {
  regel: string;
  sleutel: string;
  punten: number;
  status: Status;
}

export interface Boeking {
  regel: string;
  sleutel: string;
  punten: number;
}

export interface BestaandeBoeking extends Boeking {
  geboektOp: Date;
}

/** ISO-8601-week als "2026-W48" (UTC). */
export function isoWeek(datum: Date): string {
  const d = new Date(Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()));
  const dag = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dag); // donderdag van deze week bepaalt het jaar
  const jaarStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - jaarStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

const WEEK_RE = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;

// Het plafond geldt per kalenderdag in Nederland, niet per UTC-dag: anders zijn rond middernacht
// binnen enkele minuten twee volle plafonds te halen op wat voor de gebruiker één avond is.
const NL_DAG = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" });

export function dagSleutel(d: Date): string {
  return NL_DAG.format(d);
}

export interface Planning {
  invoegen: Boeking[];
  /** Mijlpalen die alleen door het dagplafond wachten; ze blijven morgen boekbaar. */
  teLaat: Boeking[];
}

export function planBoekingen(
  kandidaten: Mijlpaal[],
  bestaand: BestaandeBoeking[],
  nu: Date,
): Planning {
  const gezien = new Set(bestaand.map((b) => `${b.regel}\u0000${b.sleutel}`));
  const vandaag = dagSleutel(nu);
  let besteed = bestaand
    .filter((b) => dagSleutel(b.geboektOp) === vandaag)
    .reduce((som, b) => som + b.punten, 0);

  const invoegen: Boeking[] = [];
  const teLaat: Boeking[] = [];

  for (const m of kandidaten) {
    if (m.status !== "completed") continue;
    if (!Number.isInteger(m.punten) || m.punten <= 0) continue;
    if (!m.regel || !m.sleutel) continue;
    // Groter dan het dagplafond past nooit: een fout in de regeldefinitie, niet iets om stil over te slaan.
    if (m.punten > DAGPLAFOND) throw new Error(`mijlpaal ${m.regel} is groter dan het dagplafond`);
    if (m.regel === REGEL_ACTIEVE_WEEK && !WEEK_RE.test(m.sleutel)) continue;
    const sleutel = `${m.regel}\u0000${m.sleutel}`;
    if (gezien.has(sleutel)) continue;

    const boeking = { regel: m.regel, sleutel: m.sleutel, punten: m.punten };
    // Past het niet meer onder het plafond, dan boeken we niets: morgen telt de mijlpaal nog.
    if (besteed + m.punten > DAGPLAFOND) {
      teLaat.push(boeking);
      continue;
    }
    gezien.add(sleutel);
    besteed += m.punten;
    invoegen.push(boeking);
  }
  return { invoegen, teLaat };
}

/** Opslag achter de planning; de Drizzle-variant staat in `db/punten-store.ts`. */
export interface BoekStore {
  /** Draait `werk` met een vergrendeling per deelnemer, zodat het dagplafond niet te omzeilen is. */
  metSlot<T>(sub: string, werk: (tx: BoekTransactie) => Promise<T>): Promise<T>;
}

export interface BoekTransactie {
  bestaande(sub: string): Promise<BestaandeBoeking[]>;
  /** Voegt toe met "bij conflict niets doen" en geeft alleen de echt ingevoegde rijen terug. */
  voegToe(sub: string, rijen: Boeking[], nu: Date): Promise<Boeking[]>;
}

export async function boek(
  store: BoekStore,
  sub: string,
  kandidaten: Mijlpaal[],
  nu: Date = new Date(),
): Promise<Boeking[]> {
  return store.metSlot(sub, async (tx) => {
    const bestaand = await tx.bestaande(sub);
    const { invoegen } = planBoekingen(kandidaten, bestaand, nu);
    if (invoegen.length === 0) return [];
    return tx.voegToe(sub, invoegen, nu);
  });
}

/** Mijlpaal voor de actieve week van `moment`. Kleine vaste beloning: geen reden om vaker te komen dan nodig. */
export function actieveWeekMijlpaal(moment: Date, punten = 5): Mijlpaal {
  return { regel: REGEL_ACTIEVE_WEEK, sleutel: isoWeek(moment), punten, status: "completed" };
}
