// Lesson 3 — choose two primes, derive the public modulus n and the secret φ(n).
import { h, clear } from '../ui.js';
import { trialDivision, randomPrime } from '../rsa.js';
import { t, rich } from '../i18n.js';

const PRESETS = [
  [61, 53],
  [7, 11],
  [101, 103],
  [1009, 997],
];

export function mount(root) {
  const state = { p: 61, q: 53 };

  const pIn = numIn(state.p, 'p', (v) => { state.p = v; render(); });
  const qIn = numIn(state.q, 'q', (v) => { state.q = v; render(); });
  const presets = h(
    'div',
    { class: 'chips' },
    PRESETS.map(([p, q]) =>
      h('button', { class: 'chip', type: 'button', onclick: () => { state.p = p; state.q = q; pIn.input.value = p; qIn.input.value = q; render(); } }, `${p} × ${q}`),
    ),
    h('button', {
      class: 'chip', type: 'button', onclick: () => {
        state.p = Number(randomPrime(10));
        state.q = Number(randomPrime(10));
        if (state.q === state.p) state.q = Number(randomPrime(11));
        pIn.input.value = state.p;
        qIn.input.value = state.q;
        render();
      },
    }, t('pr.random')),
  );
  const checks = h('div', { class: 'primechecks' });
  const out = h('div', { class: 'keygrid' });
  root.append(
    h('p', { class: 'hint' }, t('pr.hint')),
    h('div', { class: 'row' }, pIn.label, qIn.label),
    presets,
    checks,
    out,
    h('p', { class: 'muted small' }, t('pr.note')),
  );

  function describePrime(name, v) {
    if (v < 2) return h('p', { class: 'bad' }, rich(t('pr.tooSmall'), { name, v }));
    const { q: rest, p: f } = trialDivision(v);
    if (rest === 1) return h('p', { class: 'good' }, rich(t('pr.isPrime'), { name, v, sq: Math.floor(Math.sqrt(v)) }));
    return h('p', { class: 'bad' }, rich(t('pr.notPrime'), { name, v, f, g: rest }));
  }

  function render() {
    const { p, q } = state;
    clear(checks);
    clear(out);
    checks.append(describePrime('p', p), describePrime('q', q));
    if (p < 2 || q < 2) return;
    if (p === q) {
      out.append(h('p', { class: 'bad' }, t('pr.same')));
      return;
    }
    if (trialDivision(p).q !== 1 || trialDivision(q).q !== 1) {
      out.append(h('p', { class: 'muted' }, t('pr.needPrimes')));
      return;
    }
    const n = p * q;
    const phi = (p - 1) * (q - 1);
    out.append(
      h('div', { class: 'keyrow pub' }, h('span', { class: 'lbl' }, t('pr.pubLabel')), h('code', {}, rich(t('pr.nEq'), { p, q, n }))),
      h('div', { class: 'keyrow sec' }, h('span', { class: 'lbl' }, t('pr.secLabel')), h('code', {}, rich(t('pr.phiEq'), { p, q, phi }))),
    );
  }

  render();
}

function numIn(value, name, onChange) {
  const input = h('input', { class: 'numin', type: 'number', min: 2, max: 9999, value, 'aria-label': name });
  input.addEventListener('input', () => onChange(Math.max(0, Math.min(9999, Math.trunc(Number(input.value) || 0)))));
  return { input, label: h('label', { class: 'field' }, h('span', {}, `${name} =`), input) };
}
