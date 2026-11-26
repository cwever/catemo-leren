// Contract van GET /api/ui/mijn-leerstappen (bestaat nog niet; eigen PR op http-api).
// Alleen een eerste datum en actieve ISO-weken per stap: geen inhoud, geen betaalgegevens.

export interface Leerstap {
  stap: string;
  eerste_keer: string | null;
  actieve_weken: string[];
}

export interface Leerstappen {
  stappen: Leerstap[];
}

function isLeerstap(v: unknown): v is Leerstap {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.stap === "string" &&
    (o.eerste_keer === null || typeof o.eerste_keer === "string") &&
    Array.isArray(o.actieve_weken) &&
    o.actieve_weken.every((w) => typeof w === "string")
  );
}

/** Geeft `null` bij elke fout (netwerk, 404, vreemde vorm): de pagina verbergt dan de controle. */
export async function haalLeerstappen(
  token: string,
  opties: { baseUrl?: string; fetchImpl?: typeof fetch } = {},
): Promise<Leerstappen | null> {
  const baseUrl = opties.baseUrl ?? process.env.NEXT_PUBLIC_CATEMO_API_URL;
  if (!baseUrl) return null;
  const doFetch = opties.fetchImpl ?? fetch;
  try {
    const res = await doFetch(`${baseUrl}/api/ui/mijn-leerstappen`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (typeof data !== "object" || data === null) return null;
    const stappen = (data as { stappen?: unknown }).stappen;
    if (!Array.isArray(stappen) || !stappen.every(isLeerstap)) return null;
    return { stappen };
  } catch {
    return null;
  }
}

/** Een stap is gedaan zodra er een eerste datum is. */
export function stapGedaan(l: Leerstappen, stap: string): boolean {
  return l.stappen.some((s) => s.stap === stap && s.eerste_keer !== null);
}
