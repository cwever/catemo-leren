import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // Alleen nodig voor migrate/studio; generate draait offline.
  dbCredentials: { url: process.env.LEREN_DATABASE_URL ?? "" },
  schemaFilter: ["leren"],
});
