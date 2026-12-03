// Lesson 4 — Euler's totient: how many numbers below n share no factor with n.
import { h, clear, slider } from '../ui.js';
import { trialDivision } from '../rsa.js';
import { t, rich } from '../i18n.js';

const gcdN = (a, b) => {
  while (b) [a, b] = [b, a % b];
  return a;
};

export function mount(root) {
  const state = { n: 15 };
  const out = h('strong', { class: 'accent' }, String(state.n));
  const grid = h('div', { class: 'coprimegrid' });
  const info = h('div', { class: 'calcbox' });

  root.append(
    h('p', { class: 'hint' }, t('tt.hint')),
    h(
      'div',
      { class: 'row' },
      h('span', { class: 'muted' }, 'n ='),
      slider({
        min: 2,
        max: 60,
        value: state.n,
        label: 'n',
        onInput: (v) => {
          state.n = v;
          out.textContent = String(v);
          render();
        },
      }),
      out,
    ),
    grid,
    info,
    h('p', { class: 'muted small' }, t('tt.rule')),
  );

  function render() {
    const n = state.n;
    clear(grid);
    const coprime = [];
    for (let k = 1; k <= n; k++) {
      const g = gcdN(k, n);
      if (g === 1) coprime.push(k);
      grid.append(
        h('span', { class: g === 1 ? 'cell cop' : 'cell', title: g === 1 ? '' : t('tt.shares', { g }) }, String(k)),
      );
    }

    clear(info);
    const f = trialDivision(n);
    info.append(h('p', {}, rich(t('tt.phi'), { n, phi: coprime.length, list: coprime.join(', ') })));
    if (f.q === 1) {
      info.append(h('p', { class: 'muted small' }, rich(t('tt.prime'), { n, phi: n - 1 })));
    } else if (f.p !== f.q && trialDivision(f.p).q === 1 && trialDivision(f.q).q === 1) {
      const [p, q] = [f.p, f.q];
      info.append(h('p', { class: 'muted small' }, rich(t('tt.semi'), { n, p, q, phi: (p - 1) * (q - 1) })));
    }
  }

  render();
}
