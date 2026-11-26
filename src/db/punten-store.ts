import { eq, sql } from "drizzle-orm";
import type { BestaandeBoeking, BoekStore, BoekTransactie } from "@/lib/punten";
import type { Db } from "./client";
import { badgeToegekend, deelnemer, puntenBoeking } from "./schema";

export function drizzleStore(db: Db): BoekStore {
  return {
    metSlot: (sub, werk) =>
      db.transaction(async (tx) => {
        // Eén boeking tegelijk per deelnemer, anders kunnen twee verzoeken samen over het dagplafond heen.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${sub}))`);
        await tx.insert(deelnemer).values({ sub }).onConflictDoNothing();
        const t: BoekTransactie = {
          async bestaande(s) {
            const rijen = await tx.select().from(puntenBoeking).where(eq(puntenBoeking.sub, s));
            return rijen.map<BestaandeBoeking>((r) => ({
              regel: r.regel,
              sleutel: r.sleutel,
              punten: r.punten,
              geboektOp: r.geboektOp,
            }));
          },
          async voegToe(s, rijen, nu) {
            return tx
              .insert(puntenBoeking)
              .values(rijen.map((r) => ({ ...r, sub: s, geboektOp: nu })))
              .onConflictDoNothing({
                target: [puntenBoeking.sub, puntenBoeking.regel, puntenBoeking.sleutel],
              })
              .returning({
                regel: puntenBoeking.regel,
                sleutel: puntenBoeking.sleutel,
                punten: puntenBoeking.punten,
              });
          },
        };
        return werk(t);
      }),
  };
}

export interface Overzicht {
  punten: number;
  badges: string[];
}

export async function leesOverzicht(db: Db, sub: string): Promise<Overzicht> {
  const [som] = await db
    .select({ totaal: sql<number>`coalesce(sum(${puntenBoeking.punten}), 0)::int` })
    .from(puntenBoeking)
    .where(eq(puntenBoeking.sub, sub));
  const badges = await db
    .select({ badge: badgeToegekend.badge })
    .from(badgeToegekend)
    .where(eq(badgeToegekend.sub, sub));
  return { punten: som?.totaal ?? 0, badges: badges.map((b) => b.badge) };
}
