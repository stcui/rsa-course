// Lesson 9 — factoring the public modulus: trial division against key size.
import { h, clear, slider } from '../ui.js';
import { gcd, modInverse, modPow, randomPrime, trialDivision } from '../rsa.js';
import { t, tn, rich, fmt } from '../i18n.js';

const E = 65537n;
const MAX_SHOWN = 12;

/** A fresh toy key with a modulus of about `bits` bits. */
function makeKey(bits) {
  for (;;) {
    const p = randomPrime(Math.floor(bits / 2));
    const q = randomPrime(Math.ceil(bits / 2));
    if (p === q) continue;
    const phi = (p - 1n) * (q - 1n);
    if (gcd(E, phi) !== 1n) continue;
    return { p, q, n: p * q, phi, d: modInverse(E, phi) };
  }
}

export function mount(root, store) {
  const state = { bits: 24, key: makeKey(24), result: null };

  const bitsOut = h('strong', { class: 'accent' }, String(state.bits));
  const info = h('div', { class: 'calcbox' });
  const actions = h('div', { class: 'row' });
  const result = h('div', { class: 'calcbox' });

  root.append(
    h('p', { class: 'hint' }, t('at.hint')),
    h(
      'div',
      { class: 'row' },
      h('span', { class: 'muted' }, t('at.bits') + ' ='),
      slider({
        min: 12,
        max: 44,
        value: state.bits,
        label: t('at.bits'),
        onInput: (v) => {
          state.bits = v;
          bitsOut.textContent = String(v);
          newKey();
        },
      }),
      bitsOut,
    ),
    info,
    actions,
    result,
    h('p', { class: 'muted small' }, t('at.grow')),
    h('p', { class: 'muted small' }, t('at.real')),
  );

  function newKey() {
    state.key = makeKey(state.bits);
    state.result = null;
    render(store);
  }

  function attack() {
    const t0 = performance.now();
    const { p, q, tries } = trialDivision(Number(state.key.n));
    const ms = performance.now() - t0;
    state.result = { p: BigInt(p), q: BigInt(q), tries, ms };
    render(store);
  }

  function render(s) {
    const { key } = state;
    clear(info);
    info.append(
      h('p', {}, rich(t('at.pub'), { n: String(key.n), e: String(E), bits: key.n.toString(2).length })),
    );

    clear(actions);
    actions.append(
      h('button', { class: 'btn primary', type: 'button', onclick: attack }, t('at.attack')),
      h('button', { class: 'btn ghost', type: 'button', onclick: newKey }, t('at.newKey')),
    );

    clear(result);
    if (!state.result) {
      result.append(h('p', { class: 'muted' }, t('at.notYet')));
    } else {
      const r = state.result;
      const phi = (r.p - 1n) * (r.q - 1n);
      const d = modInverse(E, phi);
      const ok = r.p * r.q === key.n;
      result.append(
        h('p', {}, rich(t('at.found'), { p: String(r.p), q: String(r.q) })),
        h('p', { class: 'muted small' }, rich(t('at.cost'), { tries: fmt(r.tries), ms: r.ms.toFixed(1) })),
        h('p', {}, rich(t('at.phiD'), { phi: String(phi), d: String(d) })),
      );
      if (s.bytes.length && ok) {
        const cts = [...s.bytes].map((b) => modPow(BigInt(b), E, key.n));
        const got = cts.map((c) => modPow(c, d, key.n));
        const intact = got.every((g, i) => g === BigInt(s.bytes[i]));
        result.append(
          h('p', { class: intact ? 'good' : 'bad' }, intact ? rich(t('at.dec'), { text: new TextDecoder().decode(s.bytes) }) : t('at.decBad')),
          h('p', { class: 'muted small' }, rich(t('at.ct'), { nums: cts.slice(0, MAX_SHOWN).map(String).join(' '), total: tn('unit.byte', cts.length) })),
        );
      }
    }
  }

  store.subscribe(render);
}
