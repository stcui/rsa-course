// Lesson 7 — square-and-multiply: powers of huge numbers in a handful of steps.
import { h, clear } from '../ui.js';
import { DEMO, modPowSteps } from '../rsa.js';
import { t, tn, rich, fmt } from '../i18n.js';

const PRESETS = [
  { label: 'e = 17', exp: 17 },
  { label: 'd = 2753', exp: 2753 },
  { label: 'e = 65537', exp: 65537 },
];

export function mount(root) {
  const K = DEMO;
  const state = { base: 65, exp: 2753 };

  const baseIn = numIn(state.base, 'base', 1, Number(K.n) - 1, (v) => { state.base = v; render(); });
  const expIn = numIn(state.exp, 'exp', 1, 65537, (v) => { state.exp = v; render(); });
  const body = h('div', { class: 'pm-body' });

  root.append(
    h('p', { class: 'hint' }, rich(t('pm.hint'), { n: K.n })),
    h('div', { class: 'row' }, baseIn.label, expIn.label),
    h(
      'div',
      { class: 'chips' },
      PRESETS.map((p) =>
        h('button', {
          class: 'chip', type: 'button', onclick: () => {
            state.exp = p.exp;
            expIn.input.value = p.exp;
            render();
          },
        }, p.label),
      ),
    ),
    body,
  );

  function render() {
    clear(body);
    const base = BigInt(state.base);
    const exp = BigInt(state.exp);
    const n = K.n;
    const { result, bits, steps } = modPowSteps(base, exp, n);
    const squarings = bits.length - 1;
    const multiplies = [...bits].filter((b) => b === '1').length - 1;

    body.append(
      h('p', { class: 'formula' }, rich(t('pm.result'), { base: state.base, exp: state.exp, n, res: String(result) })),
      h(
        'table',
        { class: 'calc' },
        h('thead', {}, h('tr', {}, ['pm.th.bit', 'pm.th.sq', 'pm.th.mul', 'pm.th.res'].map((k) => h('th', {}, t(k))))),
        h(
          'tbody',
          {},
          steps.map((st) =>
            h('tr', { class: st.multiplied ? 'hit' : '' },
              h('td', {}, st.bit),
              h('td', {}, String(st.squared)),
              h('td', {}, st.multiplied ? '×' + state.base : '·'),
              h('td', {}, String(st.value)),
            ),
          ),
        ),
      ),
      h('div', { class: 'calcbox' },
        h('p', {}, rich(t('pm.naive'), { count: fmt(state.exp - 1) })),
        h('p', {}, rich(t('pm.fast'), {
          sq: tn('unit.squaring', squarings),
          mul: tn('unit.multiply', multiplies),
        })),
      ),
      h('p', { class: 'muted small' }, t('pm.rule')),
    );
  }

  render();
}

function numIn(value, name, min, max, onChange) {
  const input = h('input', { class: 'numin wide', type: 'number', min, max, value, 'aria-label': name });
  input.addEventListener('input', () => {
    const v = Math.max(min, Math.min(max, Math.trunc(Number(input.value) || min)));
    onChange(v);
  });
  return { input, label: h('label', { class: 'field' }, h('span', {}, `${name} =`), input) };
}
