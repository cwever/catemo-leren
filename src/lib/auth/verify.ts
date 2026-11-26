import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

// Zelfde strengheid als de Python-API: alleen een asymmetrisch algoritme (EdDSA, wat auth-v21
// tekent), issuer verplicht. Geen dev-omweg: zonder configuratie weigeren we alles.

export class AuthError extends Error {}
export class AuthConfigError extends AuthError {}

export interface Verified {
  sub: string;
}

interface Opties {
  /** Voor tests: een lokale sleutelset in plaats van de JWKS-URL. */
  keys?: JWTVerifyGetKey;
  env?: Record<string, string | undefined>;
}

const remoteSets = new Map<string, JWTVerifyGetKey>();

function remoteKeys(url: string): JWTVerifyGetKey {
  let set = remoteSets.get(url);
  if (!set) {
    set = createRemoteJWKSet(new URL(url));
    remoteSets.set(url, set);
  }
  return set;
}

export function bearerFromHeader(header: string | null | undefined): string | null {
  if (!header || !header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** Controleert het token en geeft ALLEEN `sub` terug. E-mail, naam en andere claims verlaten deze functie nooit. */
export async function verifyToken(token: string, opties: Opties = {}): Promise<Verified> {
  const env = opties.env ?? process.env;
  const issuer = env.LEREN_JWT_ISSUER;
  const jwksUrl = env.LEREN_JWKS_URL;
  // Ook bij injecteerbare sleutels blijft de issuer verplicht: anders testen we een lossere variant dan productie.
  if (!issuer || (!opties.keys && !jwksUrl)) {
    throw new AuthConfigError("authenticatie niet geconfigureerd");
  }
  const keys = opties.keys ?? remoteKeys(jwksUrl as string);
  const audience = env.LEREN_JWT_AUDIENCE || undefined;

  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["EdDSA"],
      issuer,
      audience,
      requiredClaims: ["sub", "exp"],
    });
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      throw new AuthError("token zonder subject");
    }
    return { sub: payload.sub };
  } catch (e) {
    if (e instanceof AuthError) throw e;
    // Alleen de klasse, nooit de tekst van de bibliotheek: die kan claimwaarden bevatten.
    const klasse = e instanceof errors.JOSEError ? e.code : "ONBEKEND";
    throw new AuthError(`ongeldig token (${klasse})`);
  }
}

/** Voor route handlers: Authorization-header naar `{ sub }` of `null`. Configuratiefouten blijven fouten. */
export async function verifyRequest(req: Request, opties: Opties = {}): Promise<Verified | null> {
  const token = bearerFromHeader(req.headers.get("authorization"));
  if (!token) return null;
  try {
    return await verifyToken(token, opties);
  } catch (e) {
    if (e instanceof AuthConfigError) throw e;
    return null;
  }
}
