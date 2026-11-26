// Browser-kant: het JWT komt uit de sessiecookie van auth-v21, net als in de Catemo-app.
// We bewaren het niet; elke aanroep vraagt het (kortlevende) token opnieuw.

export async function fetchBearerToken(
  authUrl: string | undefined = process.env.NEXT_PUBLIC_AUTH_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (!authUrl) return null;
  try {
    const res = await fetchImpl(`${authUrl}/api/auth/token`, { credentials: "include" });
    if (!res.ok) return null;
    const data: { token?: unknown } = await res.json();
    return typeof data.token === "string" && data.token ? data.token : null;
  } catch {
    return null;
  }
}
