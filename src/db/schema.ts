import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  integer,
  pgSchema,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// Eigen schema met eigen rol. Bewust geen e-mail of naam: alleen `sub` uit het JWT.
export const leren = pgSchema("leren");

export const bron = leren.enum("bron", ["leeromgeving", "catemo"]);

export const deelnemer = leren.table("deelnemer", {
  sub: text("sub").primaryKey(),
  aangemaaktOp: timestamp("aangemaakt_op", { withTimezone: true }).notNull().defaultNow(),
  herinneringenOptIn: boolean("herinneringen_opt_in").notNull().default(false),
});

export const stapVoltooid = leren.table(
  "stap_voltooid",
  {
    sub: text("sub").notNull(),
    module: text("module").notNull(),
    stap: text("stap").notNull(),
    voltooidOp: timestamp("voltooid_op", { withTimezone: true }).notNull().defaultNow(),
    bron: bron("bron").notNull(),
  },
  (t) => [unique("stap_voltooid_uniek").on(t.sub, t.module, t.stap)],
);

// Alleen toevoegen. De unieke sleutel is de anti-gaming-regel: dezelfde mijlpaal telt één keer.
export const puntenBoeking = leren.table(
  "punten_boeking",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    sub: text("sub").notNull(),
    regel: text("regel").notNull(),
    sleutel: text("sleutel").notNull(),
    punten: integer("punten").notNull(),
    geboektOp: timestamp("geboekt_op", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("punten_boeking_uniek").on(t.sub, t.regel, t.sleutel),
    check("punten_boeking_punten_positief", sql.raw(`"punten" > 0`)),
  ],
);

export const badgeToegekend = leren.table(
  "badge_toegekend",
  {
    sub: text("sub").notNull(),
    badge: text("badge").notNull(),
    toegekendOp: timestamp("toegekend_op", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("badge_toegekend_uniek").on(t.sub, t.badge)],
);
