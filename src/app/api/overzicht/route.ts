import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { leesOverzicht } from "@/db/punten-store";
import { AuthConfigError, AuthUnavailableError, verifyRequest } from "@/lib/auth/verify";

export const dynamic = "force-dynamic";

const GEEN_CACHE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  let wie;
  try {
    wie = await verifyRequest(req);
  } catch (e) {
    if (e instanceof AuthConfigError || e instanceof AuthUnavailableError) {
      return NextResponse.json({ fout: "niet beschikbaar" }, { status: 503, headers: GEEN_CACHE });
    }
    throw e;
  }
  if (!wie) return NextResponse.json({ fout: "niet ingelogd" }, { status: 401, headers: GEEN_CACHE });

  const db = getDb();
  if (!db) return NextResponse.json({ fout: "niet beschikbaar" }, { status: 503, headers: GEEN_CACHE });

  try {
    return NextResponse.json(await leesOverzicht(db, wie.sub), { headers: GEEN_CACHE });
  } catch {
    // Geen details naar buiten: een databasefout kan een verbindings-URL bevatten.
    return NextResponse.json({ fout: "niet beschikbaar" }, { status: 503, headers: GEEN_CACHE });
  }
}
