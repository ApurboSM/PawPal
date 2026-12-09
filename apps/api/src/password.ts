import { scrypt, randomBytes, timingSafeEqual, type ScryptOptions } from "crypto";

// Hand-rolled rather than promisify(scrypt): promisify picks the 3-argument
// overload, so the options object carrying the cost parameters has nowhere to go.
const scryptAsync = (password: string, salt: string, keylen: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) =>
      err ? reject(err) : resolve(derivedKey),
    );
  });

/**
 * Current scrypt cost.
 *
 * N=32768 (r=8, p=1) needs roughly 128 * N * r = 33MB per hash. That is a
 * deliberate middle ground: OWASP suggests N=2^17, but that is ~134MB per hash,
 * and this API runs on a small Render instance where a handful of concurrent
 * logins would exhaust memory — turning a password-strength improvement into a
 * denial-of-service. The login route is rate limited, which covers the offline
 * -cracking gap this leaves. Raise N here when the instance grows; existing
 * hashes keep working, see below.
 */
const SCRYPT_N = 32768;
const SCRYPT_r = 8;
const SCRYPT_p = 1;
const KEY_LENGTH = 64;

// scrypt refuses to allocate past maxmem (32MB by default), so it has to be
// raised in step with N or hashing throws.
const maxmem = 256 * SCRYPT_N * SCRYPT_r;

type Params = { N: number; r: number; p: number };

const LEGACY_PARAMS: Params = { N: 16384, r: 8, p: 1 }; // Node's scrypt defaults

async function derive(password: string, salt: string, { N, r, p }: Params) {
  return scryptAsync(password, salt, KEY_LENGTH, {
    N,
    r,
    p,
    maxmem: Math.max(32 * 1024 * 1024, 256 * N * r),
  });
}

/**
 * Produces "scrypt$N$r$p$<hex hash>$<hex salt>".
 *
 * The older format was "<hex hash>.<hex salt>" with the cost parameters implied.
 * That made the cost impossible to change: verifying an existing hash with new
 * parameters yields a different digest, so raising it would have locked out every
 * existing user. Recording the parameters makes future increases a non-event.
 */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = await derive(password, salt, { N: SCRYPT_N, r: SCRYPT_r, p: SCRYPT_p });
  return `scrypt$${SCRYPT_N}$${SCRYPT_r}$${SCRYPT_p}$${buf.toString("hex")}$${salt}`;
}

function parseStored(stored: string): { hashed: string; salt: string; params: Params } | null {
  if (stored.startsWith("scrypt$")) {
    const [, n, r, p, hashed, salt] = stored.split("$");
    const params = { N: Number(n), r: Number(r), p: Number(p) };
    if (!hashed || !salt || !Number.isInteger(params.N) || !Number.isInteger(params.r) || !Number.isInteger(params.p)) {
      return null;
    }
    return { hashed, salt, params };
  }

  // Legacy "<hex hash>.<hex salt>".
  const [hashed, salt] = stored.split(".");
  if (!hashed || !salt) return null;
  return { hashed, salt, params: LEGACY_PARAMS };
}

export async function comparePasswords(supplied: string, stored: string) {
  // Anything unparseable (a legacy plain-text row, a truncated value) must fail
  // the check rather than throw — an exception here escapes the passport verify
  // callback and takes the whole process down.
  const parsed = stored ? parseStored(stored) : null;
  if (!parsed) {
    return false;
  }

  const hashedBuf = Buffer.from(parsed.hashed, "hex");

  let suppliedBuf: Buffer;
  try {
    suppliedBuf = await derive(supplied, parsed.salt, parsed.params);
  } catch {
    // Absurd stored parameters would otherwise throw out of the verify callback.
    return false;
  }

  if (hashedBuf.length !== suppliedBuf.length) {
    return false;
  }

  return timingSafeEqual(hashedBuf, suppliedBuf);
}

/**
 * True when `stored` was produced with weaker parameters than the current ones,
 * so the caller can transparently re-hash after a successful login.
 */
export function needsRehash(stored: string): boolean {
  const parsed = stored ? parseStored(stored) : null;
  if (!parsed) return false;
  return parsed.params.N < SCRYPT_N || parsed.params.r < SCRYPT_r || parsed.params.p < SCRYPT_p;
}

export { maxmem as scryptMaxmem };
