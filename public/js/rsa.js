// RSA number theory with BigInt. This is a teaching implementation: textbook RSA
// (no padding, not constant-time). Every function here is small enough to read
// in one sitting, and the widgets show their intermediate values.

export function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

/** base^exp mod m, square-and-multiply. */
export function modPow(base, exp, mod) {
  if (mod === 1n) return 0n;
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= 1n;
  }
  return result;
}

/**
 * The same algorithm, left to right over the bits of the exponent, recording
 * each step: the bit read, the value after squaring, and whether a multiply followed.
 */
export function modPowSteps(base, exp, mod) {
  const bits = exp.toString(2);
  const b = ((base % mod) + mod) % mod;
  const steps = [];
  let r = 1n % mod;
  for (const bit of bits) {
    r = (r * r) % mod;
    const squared = r;
    const multiplied = bit === '1';
    if (multiplied) r = (r * b) % mod;
    steps.push({ bit, squared, multiplied, value: r });
  }
  return { result: r, bits, steps };
}

/**
 * Extended Euclid. Returns g = gcd(a, b) and x, y with a·x + b·y = g, plus the
 * table of rows (quotient, remainder, s, t) for display.
 */
export function egcd(a, b) {
  const rows = [
    { q: null, r: a, s: 1n, t: 0n },
    { q: null, r: b, s: 0n, t: 1n },
  ];
  while (rows[rows.length - 1].r !== 0n) {
    const [prev2, prev1] = rows.slice(-2);
    const q = prev2.r / prev1.r;
    rows.push({
      q,
      r: prev2.r - q * prev1.r,
      s: prev2.s - q * prev1.s,
      t: prev2.t - q * prev1.t,
    });
  }
  const last = rows[rows.length - 2];
  return { g: last.r, x: last.s, y: last.t, rows };
}

/** a⁻¹ mod m (throws when gcd(a, m) ≠ 1). Runs Euclid on (m, a) so the table starts at m. */
export function modInverse(a, m) {
  const { g, y } = egcd(m, a);
  if (g !== 1n) throw new Error('no inverse: gcd is not 1');
  return ((y % m) + m) % m;
}

const WITNESSES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];

/** Miller–Rabin. Deterministic for n < 3.3·10²⁴, overwhelmingly reliable beyond. */
export function isPrime(n) {
  if (n < 2n) return false;
  for (const p of WITNESSES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let r = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    r++;
  }
  witness: for (const a of WITNESSES) {
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let i = 1; i < r; i++) {
      x = (x * x) % n;
      if (x === n - 1n) continue witness;
    }
    return false;
  }
  return true;
}

/** Smallest factor by trial division, with the number of divisions tried. Safe for n < 2⁵³. */
export function trialDivision(n) {
  if (n % 2 === 0) return { p: 2, q: n / 2, tries: 1 };
  let tries = 0;
  for (let d = 3; d * d <= n; d += 2) {
    tries++;
    if (n % d === 0) return { p: d, q: n / d, tries };
  }
  return { p: n, q: 1, tries };
}

/** A random prime with exactly `bits` bits. */
export function randomPrime(bits) {
  const bytes = new Uint8Array(Math.ceil(bits / 8));
  for (;;) {
    crypto.getRandomValues(bytes);
    let x = 0n;
    for (const b of bytes) x = (x << 8n) | BigInt(b);
    x &= (1n << BigInt(bits)) - 1n;
    x |= (1n << BigInt(bits - 1)) | 1n;
    if (isPrime(x)) return x;
  }
}

/** Build a textbook RSA key pair from two primes and a public exponent. */
export function makeKey(p, q, e = 17n) {
  const n = p * q;
  const phi = (p - 1n) * (q - 1n);
  if (gcd(e, phi) !== 1n) throw new Error('e must be coprime with φ(n)');
  const d = modInverse(e, phi);
  return { p, q, n, e, phi, d };
}

/** The toy key used by lessons 1–7 and 9: small enough to follow by hand. */
export const DEMO = makeKey(61n, 53n, 17n); // n = 3233, φ = 3120, d = 2753

export const encrypt = (m, key) => modPow(m, key.e, key.n);
export const decrypt = (c, key) => modPow(c, key.d, key.n);

/** Big-endian bytes → integer, and back (left-padded to `len` bytes). */
export function bytesToBig(bytes) {
  let x = 0n;
  for (const b of bytes) x = (x << 8n) | BigInt(b);
  return x;
}

export function bigToBytes(x, len) {
  const out = new Uint8Array(len);
  for (let i = len - 1; i >= 0; i--) {
    out[i] = Number(x & 0xffn);
    x >>= 8n;
  }
  return out;
}

export function b64urlToBytes(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

/** DigestInfo prefix for SHA-256 (RFC 8017, §9.2). */
const SHA256_DIGEST_INFO = Uint8Array.from([
  0x30, 0x31, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05, 0x00, 0x04, 0x20,
]);

/** EMSA-PKCS1-v1_5 encoding: 00 01 FF… 00 ‖ DigestInfo ‖ hash, `k` bytes long. */
export function pkcs1v15Encode(hash, k) {
  const T = new Uint8Array(SHA256_DIGEST_INFO.length + hash.length);
  T.set(SHA256_DIGEST_INFO);
  T.set(hash, SHA256_DIGEST_INFO.length);
  const ps = k - T.length - 3;
  const em = new Uint8Array(k);
  em[1] = 1;
  em.fill(0xff, 2, 2 + ps);
  em.set(T, 3 + ps);
  return em;
}
