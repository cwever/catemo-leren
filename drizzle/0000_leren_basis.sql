-- NIET TOEGEPAST. Dit bestand is offline gegenereerd (drizzle-kit generate), zonder database.
-- Toepassen vraagt de coordinator (migratienummer en route) en Chris' "ja", per omgeving.
CREATE SCHEMA IF NOT EXISTS "leren";
--> statement-breakpoint
CREATE TYPE "leren"."bron" AS ENUM('leeromgeving', 'catemo');--> statement-breakpoint
CREATE TABLE "leren"."badge_toegekend" (
	"sub" text NOT NULL,
	"badge" text NOT NULL,
	"toegekend_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "badge_toegekend_uniek" UNIQUE("sub","badge")
);
--> statement-breakpoint
CREATE TABLE "leren"."deelnemer" (
	"sub" text PRIMARY KEY NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL,
	"herinneringen_opt_in" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leren"."punten_boeking" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "leren"."punten_boeking_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"sub" text NOT NULL,
	"regel" text NOT NULL,
	"sleutel" text NOT NULL,
	"punten" integer NOT NULL,
	"geboekt_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "punten_boeking_uniek" UNIQUE("sub","regel","sleutel"),
	CONSTRAINT "punten_boeking_punten_positief" CHECK ("punten" > 0)
);
--> statement-breakpoint
CREATE TABLE "leren"."stap_voltooid" (
	"sub" text NOT NULL,
	"module" text NOT NULL,
	"stap" text NOT NULL,
	"voltooid_op" timestamp with time zone DEFAULT now() NOT NULL,
	"bron" "leren"."bron" NOT NULL,
	CONSTRAINT "stap_voltooid_uniek" UNIQUE("sub","module","stap")
);
