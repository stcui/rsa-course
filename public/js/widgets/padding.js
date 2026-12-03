// Lesson 8 — textbook RSA is deterministic; OAEP adds fresh randomness (real WebCrypto).
import { h, clear } from '../ui.js';
import { DEMO, encrypt, toHex } from '../rsa.js';
import { t, rich } from '../i18n.js';

const OAEP_MAX = 214; // 256 − 2·32 − 2 bytes for a 2048-bit key with SHA-256
const CANDIDATES = ['yes', 'no'];
const enc = new TextEncoder();

// Generated once per page load (promise cached, so concurrent callers share it);
// reused when widgets are re-mounted for a new language.
let oaepPromise = null;
let oaep = null;
function ensureOaep() {
  oaepPromise ??= crypto.subtle
    .generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, false, ['encrypt', 'decrypt'])
    .then((kp) => (oaep = kp));
  return oaepPromise;
}

export function mount(root, store) {
  const K = DEMO;
  let token = 0;

  const textbook = h('div', { class: 'calcbox' });
  const oaepBox = h('div', { class: 'calcbox' });
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: generate }, t('pd.oaepBtn'));
  if (oaep) btn.hidden = true;

  root.append(
    h('h4', {}, t('pd.textbookTitle')),
    textbook,
    h('h4', {}, t('pd.oaepTitle')),
    h('p', { class: 'hint' }, t('pd.oaepHint')),
    h('div', { class: 'row' }, btn),
    oaepBox,
  );

  async function generate() {
    btn.disabled = true;
    clear(oaepBox).append(h('p', { class: 'muted' }, t('pd.wait')));
    if (!globalThis.crypto?.subtle) {
      clear(oaepBox).append(h('p', { class: 'bad' }, t('pd.noCrypto')));
      btn.disabled = false;
      return;
    }
    try {
      await ensureOaep();
      btn.hidden = true;
      update(store);
    } catch (err) {
      clear(oaepBox).append(h('p', { class: 'bad' }, `⚠ ${err.message}`));
      btn.disabled = false;
    }
  }

  function renderTextbook(s) {
    clear(textbook);
    if (!s.bytes.length) {
      textbook.append(h('p', { class: 'muted' }, t('ui.typeSomething')));
      return;
    }
    const first = [...s.bytes].map((b) => encrypt(BigInt(b), K));
    const again = [...s.bytes].map((b) => encrypt(BigInt(b), K));
    const same = first.every((c, i) => c === again[i]);
    textbook.append(
      h('p', {}, t('pd.tbSame')),
      h('code', { class: 'wire' }, first.slice(0, 16).join(' ') + (first.length > 16 ? ' …' : '')),
      h('p', { class: same ? 'good' : 'bad' }, same ? t('pd.tbSameOk') : t('pd.tbDiff')),
      h('p', { class: 'muted small' }, t('pd.tbGuessTitle')),
      guessLine(first),
    );
  }

  /** Eve knows the message is one of CANDIDATES, so she encrypts each with the public key and compares. */
  function guessLine(intercepted) {
    const word = CANDIDATES.find((w) => {
      const c = [...enc.encode(w)].map((b) => encrypt(BigInt(b), K));
      return c.length === intercepted.length && c.every((v, i) => v === intercepted[i]);
    });
    return word
      ? h('p', {}, rich(t('pd.guessHit', { word }), { word }))
      : h('p', { class: 'muted' }, rich(t('pd.guessMiss'), {}));
  }

  async function update(s) {
    const mine = ++token;
    if (!oaep) {
      clear(oaepBox);
      return;
    }
    if (s.bytes.length > OAEP_MAX) {
      clear(oaepBox).append(h('p', { class: 'bad' }, rich(t('pd.tooLong'), { n: s.bytes.length, max: OAEP_MAX })));
      return;
    }
    const { publicKey, privateKey } = oaep;
    const algo = { name: 'RSA-OAEP' };
    const c1 = new Uint8Array(await crypto.subtle.encrypt(algo, publicKey, s.bytes));
    const c2 = new Uint8Array(await crypto.subtle.encrypt(algo, publicKey, s.bytes));
    const back = new Uint8Array(await crypto.subtle.decrypt(algo, privateKey, c1));
    if (mine !== token) return;

    const differ = toHex(c1) !== toHex(c2);
    const roundTrip = back.length === s.bytes.length && back.every((b, i) => b === s.bytes[i]);
    clear(oaepBox).append(
      h('p', {}, t('pd.c1')), h('code', { class: 'wire' }, toHex(c1).slice(0, 48) + '…'),
      h('p', {}, t('pd.c2')), h('code', { class: 'wire' }, toHex(c2).slice(0, 48) + '…'),
      h('p', { class: differ ? 'good' : 'bad' }, t(differ ? 'pd.diff' : 'pd.same')),
      h('p', { class: roundTrip ? 'good' : 'bad' }, t(roundTrip ? 'pd.back' : 'pd.backBad')),
    );
  }

  store.subscribe((s) => {
    renderTextbook(s);
    update(s);
  });
}
