// Standaard uit: de hele app geeft 404 tot LEREN_AAN=1 gezet is.
export function lerenAan(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEREN_AAN === "1";
}
