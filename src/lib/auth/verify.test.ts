import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK, type JWTVerifyGetKey } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { AuthConfigError, AuthError, AuthUnavailableError, bearerFromHeader, verifyRequest, verifyToken } from "./verify";

const ISSUER = "https://auth.example.test";
// auth-v21 zet aud standaard gelijk aan zijn eigen URL
const AUD = ISSUER;
const ENV = { LEREN_JWT_ISSUER: ISSUER, LEREN_JWT_AUDIENCE: AUD, LEREN_JWKS_URL: "https://auth.example.test/api/auth/jwks" };

let privateKey: CryptoKey;
let otherPrivateKey: CryptoKey;
let keys: JWTVerifyGetKey;

async function sleutelPaar() {
  return generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true });
}

beforeAll(async () => {
  const paar = await sleutelPaar();
  privateKey = paar.privateKey as CryptoKey;
  const jwk: JWK = { ...(await exportJWK(paar.publicKey)), kid: "k1", alg: "EdDSA", use: "sig" };
  keys = createLocalJWKSet({ keys: [jwk] });
  otherPrivateKey = (await sleutelPaar()).privateKey as CryptoKey;
});

function token(opts: { issuer?: string; exp?: string | number; sub?: string | null; key?: CryptoKey; aud?: string | null } = {}) {
  let jwt = new SignJWT({ email: "iemand@example.test", name: "Testgebruiker", role: "admin" })
    .setProtectedHeader({ alg: "EdDSA", kid: "k1" })
    .setIssuer(opts.issuer ?? ISSUER)
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? "1h");
  if (opts.sub !== null) jwt = jwt.setSubject(opts.sub ?? "gebruiker-1");
  if (opts.aud !== null) jwt = jwt.setAudience(opts.aud ?? AUD);
  return jwt.sign(opts.key ?? privateKey);
}

describe("verifyToken", () => {
  it("geeft alleen sub terug, nooit e-mail, naam of andere claims", async () => {
    const res = await verifyToken(await token(), { keys, env: ENV });
    expect(res).toEqual({ sub: "gebruiker-1" });
    expect(Object.keys(res)).toEqual(["sub"]);
  });

  it("weigert een andere issuer", async () => {
    await expect(verifyToken(await token({ issuer: "https://elders.example.test" }), { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("weigert een verlopen token", async () => {
    const verlopen = Math.floor(Date.now() / 1000) - 3600;
    await expect(verifyToken(await token({ exp: verlopen }), { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("weigert een HS256-token (key-confusion)", async () => {
    const hs = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256", kid: "k1" })
      .setIssuer(ISSUER)
      .setSubject("gebruiker-1")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("een-geheim-van-minstens-32-tekens!!"));
    await expect(verifyToken(hs, { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("weigert een token zonder sub", async () => {
    await expect(verifyToken(await token({ sub: null }), { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("weigert een token dat met een andere sleutel is ondertekend", async () => {
    await expect(verifyToken(await token({ key: otherPrivateKey }), { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("weigert een andere audience als LEREN_JWT_AUDIENCE gezet is", async () => {
    const env = { ...ENV, LEREN_JWT_AUDIENCE: "leren" };
    await expect(verifyToken(await token({ aud: "anders" }), { keys, env })).rejects.toThrow(AuthError);
  });

  it("weigert een token zonder audience", async () => {
    await expect(verifyToken(await token({ aud: null }), { keys, env: ENV })).rejects.toThrow(AuthError);
  });

  it("accepteert de juiste audience", async () => {
    const env = { ...ENV, LEREN_JWT_AUDIENCE: "leren" };
    await expect(verifyToken(await token({ aud: "leren" }), { keys, env })).resolves.toEqual({ sub: "gebruiker-1" });
  });

  it("zet de foutmelding niet op de claimwaarden", async () => {
    const fout = await verifyToken(await token({ issuer: "https://elders.example.test" }), { keys, env: ENV }).catch((e) => e);
    expect(String(fout.message)).not.toContain("iemand@example.test");
    expect(String(fout.message)).not.toContain("Testgebruiker");
  });
});

describe("faalt dicht bij ontbrekende configuratie", () => {
  it("zonder issuer", async () => {
    await expect(verifyToken(await token(), { keys, env: { LEREN_JWKS_URL: ENV.LEREN_JWKS_URL } })).rejects.toThrow(AuthConfigError);
  });

  it("zonder JWKS-URL (en zonder geïnjecteerde sleutels)", async () => {
    await expect(verifyToken(await token(), { env: { LEREN_JWT_ISSUER: ISSUER } })).rejects.toThrow(AuthConfigError);
  });

  it("zonder audience", async () => {
    const { LEREN_JWT_AUDIENCE: _weg, ...zonderAud } = ENV;
    void _weg;
    await expect(verifyToken(await token(), { keys, env: zonderAud })).rejects.toThrow(AuthConfigError);
  });

  it("weigert een JWKS-URL over http buiten localhost", async () => {
    const env = { ...ENV, LEREN_JWKS_URL: "http://auth.example.test/api/auth/jwks" };
    await expect(verifyToken(await token(), { env })).rejects.toThrow(AuthConfigError);
  });

  it("staat http alleen toe op localhost", async () => {
    // Poort 9 luistert niet: de fout moet een storing zijn, geen configuratiefout.
    const env = { ...ENV, LEREN_JWKS_URL: "http://127.0.0.1:9/api/auth/jwks" };
    await expect(verifyToken(await token(), { env })).rejects.toThrow(AuthUnavailableError);
  });

  it("zonder enige configuratie", async () => {
    await expect(verifyToken(await token(), { env: {} })).rejects.toThrow(AuthConfigError);
  });
});

describe("verifyRequest", () => {
  it("leest Authorization: Bearer", async () => {
    const req = new Request("http://x/", { headers: { Authorization: `Bearer ${await token()}` } });
    expect(await verifyRequest(req, { keys, env: ENV })).toEqual({ sub: "gebruiker-1" });
  });

  it("geeft null zonder of met een kapotte header", async () => {
    expect(await verifyRequest(new Request("http://x/"), { keys, env: ENV })).toBeNull();
    const kapot = new Request("http://x/", { headers: { Authorization: "Bearer rommel" } });
    expect(await verifyRequest(kapot, { keys, env: ENV })).toBeNull();
  });

  it("laat een onbereikbare sleutelbron niet als 'niet ingelogd' doorgaan", async () => {
    const req = new Request("http://x/", { headers: { Authorization: `Bearer ${await token()}` } });
    const stuk: JWTVerifyGetKey = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(verifyRequest(req, { keys: stuk, env: ENV })).rejects.toThrow(AuthUnavailableError);
  });

  it("laat een configuratiefout niet als 'niet ingelogd' doorgaan", async () => {
    const req = new Request("http://x/", { headers: { Authorization: `Bearer ${await token()}` } });
    await expect(verifyRequest(req, { env: {} })).rejects.toThrow(AuthConfigError);
  });
});

describe("bearerFromHeader", () => {
  it("haalt het token eruit", () => {
    expect(bearerFromHeader("Bearer abc")).toBe("abc");
    expect(bearerFromHeader("bearer abc")).toBe("abc");
    expect(bearerFromHeader("Basic abc")).toBeNull();
    expect(bearerFromHeader("Bearer ")).toBeNull();
    expect(bearerFromHeader(null)).toBeNull();
  });
});
