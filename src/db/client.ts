import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let pool: Pool | null = null;

// Lui: bij import wordt nooit verbonden (tests en build raken geen database).
export function getDb() {
  const url = process.env.LEREN_DATABASE_URL;
  if (!url) return null;
  pool ??= new Pool({ connectionString: url, max: 5 });
  return drizzle(pool, { schema });
}

export type Db = NonNullable<ReturnType<typeof getDb>>;
