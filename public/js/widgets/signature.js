// Lesson 10 — sign with d, verify with e, and cross-check against WebCrypto's real key.
import { h, clear } from '../ui.js';
import { b64urlToBytes, bigToBytes, bytesToBig, modPow, pkcs1v15Encode, toHex } from '../rsa.js';
import { t, rich } from '../i18n.js';

// A real 2048-bit key, generated once per page load (exportable so we can read n, e, d).
let realPromise = null;
let realReady = false;
function ensureRealKey() {
  realPromise ??= (async () => {
    const kp = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    );
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const big = (s) => bytesToBig(b64urlToBytes(s));
    const n = big(jwk.n);
    realReady = true;
    return { kp, n, e: big(jwk.e), d: big(jwk.d), k: Math.ceil(n.toString(2).length / 8) };
  })();
  return realPromise;
}

export function mount(root, store) {
  let token = 0;
  const box = h('div', { class: 'calcbox sig' });
  root.append(h('p', { class: 'hint' }, t('sg.hint')), box, h('p', { class: 'muted small' }, t('sg.warn')));

  function waiting() {
    clear(box).append(h('p', { class: 'muted' }, t('sg.wait')));
  }

  async function update(s) {
    const mine = ++token;
    if (!globalThis.crypto?.subtle) {
      clear(box).append(h('p', { class: 'bad' }, t('sg.noCrypto')));
      return;
    }
    if (!realReady) waiting();
    const R = await ensureRealKey();
    if (mine !== token) return;

    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', s.bytes));
    const em = pkcs1v15Encode(digest, R.k);
    const m = bytesToBig(em);
    const sig = modPow(m, R.d, R.n); // ours: s = EM^d mod n
    const sigBytes = bigToBytes(sig, R.k);

    const theirs = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', R.kp.privateKey, s.bytes));
    const sameAsWebCrypto = toHex(sigBytes) === toHex(theirs);
    const openedEm = modPow(sig, R.e, R.n) === m; // ours: s^e mod n = EM ?
    const webValid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', R.kp.publicKey, sigBytes, s.bytes);

    const changed = s.bytes.length ? s.bytes.slice() : Uint8Array.of(0x21);
    if (s.bytes.length) changed[0] ^= 0x01;
    const webValidChanged = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', R.kp.publicKey, sigBytes, changed);
    if (mine !== token) return;

    const ok = (cond, key) => h('p', { class: cond ? 'good' : 'bad' }, rich(t(key), {}));
    clear(box).append(
      h('p', {}, rich(t('sg.key'), { bits: R.n.toString(2).length, e: String(R.e) })),
      h('p', {}, t('sg.digest')), h('code', { class: 'wire' }, toHex(digest)),
      h('p', {}, t('sg.em')), h('code', { class: 'wire' }, toHex(em).slice(0, 40) + '… ' + toHex(em).slice(-40)),
      h('p', {}, t('sg.sig')), h('code', { class: 'wire' }, toHex(sigBytes).slice(0, 48) + '…'),
      ok(sameAsWebCrypto, sameAsWebCrypto ? 'sg.sameOk' : 'sg.sameBad'),
      ok(openedEm && webValid, openedEm && webValid ? 'sg.verifyOk' : 'sg.verifyBad'),
      ok(!webValidChanged, webValidChanged ? 'sg.tamperBad' : 'sg.tamperOk'),
    );
  }

  store.subscribe((s) => update(s));
}
