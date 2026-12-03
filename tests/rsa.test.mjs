import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign as nodeSign } from 'node:crypto';
import {
  DEMO,
  bigToBytes,
  bytesToBig,
  decrypt,
  egcd,
  encrypt,
  isPrime,
  makeKey,
  modInverse,
  modPow,
  modPowSteps,
  pkcs1v15Encode,
  trialDivision,
} from '../public/js/rsa.js';

const naivePow = (b, e, m) => {
  let r = 1n % m;
  for (let i = 0n; i < e; i++) r = (r * b) % m;
  return r;
};

test('the toy key matches the classic textbook example', () => {
  assert.equal(DEMO.n, 3233n);
  assert.equal(DEMO.phi, 3120n);
  assert.equal(DEMO.d, 2753n);
  assert.equal(encrypt(65n, DEMO), 2790n);
  assert.equal(decrypt(2790n, DEMO), 65n);
});

test('modPow agrees with repeated multiplication', () => {
  for (let b = 0n; b < 40n; b += 3n) {
    for (let e = 0n; e < 30n; e += 2n) {
      for (const m of [2n, 7n, 97n, 3233n]) {
        assert.equal(modPow(b, e, m), naivePow(b, e, m), `${b}^${e} mod ${m}`);
      }
    }
  }
});

test('modPowSteps ends at the same value as modPow', () => {
  for (const [b, e, m] of [[65n, 2753n, 3233n], [2n, 65537n, 1000003n], [12345n, 1n, 99991n]]) {
    const { result, bits, steps } = modPowSteps(b, e, m);
    assert.equal(result, modPow(b, e, m));
    assert.equal(bits, e.toString(2));
    assert.equal(steps.length, bits.length);
  }
});

test('extended Euclid gives Bézout coefficients', () => {
  for (const [a, b] of [[3120n, 17n], [240n, 46n], [1071n, 462n], [97n, 1n]]) {
    const { g, x, y } = egcd(a, b);
    assert.equal(a * x + b * y, g);
    assert.equal(g, BigInt(gcdNum(Number(a), Number(b))));
  }
});

test('modInverse finds d = 2753 for e = 17 and φ = 3120', () => {
  assert.equal(modInverse(17n, 3120n), 2753n);
  assert.throws(() => modInverse(4n, 3120n));
});

test('isPrime agrees with trial division for small numbers', () => {
  for (let n = 2; n < 5000; n++) {
    const expected = trialDivision(n).q === 1;
    assert.equal(isPrime(BigInt(n)), expected, `isPrime(${n})`);
  }
});

test('isPrime handles large known primes and composites', () => {
  assert.equal(isPrime(2n ** 61n - 1n), true); // Mersenne prime
  assert.equal(isPrime(2n ** 61n + 1n), false); // divisible by 3
  assert.equal(isPrime(561n), false); // Carmichael number
});

test('random-looking keys round-trip every byte value', () => {
  const key = makeKey(1000003n, 1000033n, 65537n);
  for (let m = 0n; m < 256n; m++) {
    assert.equal(decrypt(encrypt(m, key), key), m, `m = ${m}`);
  }
});

test('our PKCS#1 v1.5 signature equals Node’s RSA signature', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 1024 });
  const jwk = privateKey.export({ format: 'jwk' });
  const n = bytesToBig(b64(jwk.n));
  const d = bytesToBig(b64(jwk.d));
  const e = bytesToBig(b64(jwk.e));
  const k = 128;

  for (const text of ['', 'hello world', 'RSA signatures are deterministic']) {
    const msg = Buffer.from(text);
    const digest = new Uint8Array(createHash('sha256').update(msg).digest());
    const em = pkcs1v15Encode(digest, k);
    const sig = modPow(bytesToBig(em), d, n);
    const ours = Buffer.from(bigToBytes(sig, k));
    const theirs = nodeSign('sha256', msg, privateKey);
    assert.deepEqual(ours, theirs, `signature of ${JSON.stringify(text)}`);
    assert.equal(modPow(sig, e, n), bytesToBig(em));
  }
  assert.ok(publicKey);
});

test('pkcs1v15Encode produces 00 01 FF… 00 ‖ DigestInfo ‖ hash', () => {
  const hash = new Uint8Array(32).fill(0xab);
  const em = pkcs1v15Encode(hash, 128);
  assert.equal(em.length, 128);
  assert.equal(em[0], 0x00);
  assert.equal(em[1], 0x01);
  assert.equal(em[2], 0xff);
  assert.equal(em[128 - 32 - 19 - 1], 0x00);
  assert.deepEqual(em.slice(-32), hash);
});

function gcdNum(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function b64(s) {
  return new Uint8Array(Buffer.from(s, 'base64url'));
}
