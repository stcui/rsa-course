// Lesson 2 — arithmetic on a clock face: only remainders survive.
import { h, clear, slider } from '../ui.js';
import { modPow } from '../rsa.js';
import { t, rich } from '../i18n.js';

const MAX_OPERAND = 99;

export function mount(root) {
  const state = { m: 12, a: 10, b: 5, op: 'add' };

  const modOut = h('strong', { class: 'accent' }, String(state.m));
  const modSlider = slider({
    min: 2,
    max: 24,
    value: state.m,
    label: t('cl.mod'),
    onInput: (v) => {
      state.m = v;
      modOut.textContent = String(v);
      render();
    },
  });

  const opSel = h(
    'select',
    { 'aria-label': t('cl.op') },
    [
      ['add', t('cl.opAdd')],
      ['sub', t('cl.opSub')],
      ['mul', t('cl.opMul')],
      ['pow', t('cl.opPow')],
    ].map(([v, label]) => h('option', { value: v }, label)),
  );
  opSel.value = state.op;
  opSel.addEventListener('change', () => {
    state.op = opSel.value;
    render();
  });

  const aInput = operand(state.a, t('cl.a'), (v) => { state.a = v; render(); });
  const bInput = operand(state.b, t('cl.b'), (v) => { state.b = v; render(); });

  const wheel = h('div', { class: 'clockface' });
  const explain = h('div', { class: 'calcbox' });

  root.append(
    h('p', { class: 'hint' }, t('cl.hint')),
    h('div', { class: 'row' }, h('span', { class: 'muted' }, 'm ='), modSlider, modOut),
    h('div', { class: 'row' }, aInput, opSel, bInput),
    wheel,
    explain,
  );

  function render() {
    const m = state.m;
    const a = state.a;
    const b = state.b;
    let raw = null;
    let res;
    let expr;
    if (state.op === 'pow') {
      res = Number(modPow(BigInt(a), BigInt(b), BigInt(m)));
      expr = `${a}^${b}`;
    } else {
      const sym = { add: '+', sub: '−', mul: '×' }[state.op];
      raw = state.op === 'add' ? a + b : state.op === 'sub' ? a - b : a * b;
      res = ((raw % m) + m) % m;
      expr = `${a} ${sym} ${b}`;
    }

    clear(wheel);
    const ra = a % m;
    const rb = b % m;
    for (let k = 0; k < m; k++) {
      const cls = ['cell'];
      if (k === res) cls.push('res');
      if (k === ra) cls.push('ca');
      if (state.op !== 'pow' && k === rb) cls.push('cb');
      wheel.append(h('span', { class: cls.join(' ') }, String(k)));
    }

    clear(explain);
    if (raw === null) {
      explain.append(h('p', {}, rich(t('cl.powEq'), { expr, m, res })));
    } else {
      const q = (raw - res) / m; // exact: raw = q·m + res
      explain.append(
        h('p', {}, rich(t('cl.eq'), { expr, raw, res, m })),
        h('p', { class: 'muted small' }, rich(t('cl.div'), { raw, q, m, res })),
      );
    }
    explain.append(h('p', { class: 'muted small' }, t('cl.rule')));
  }

  render();
}

function operand(value, label, onChange) {
  const input = h('input', { class: 'numin', type: 'number', min: 0, max: MAX_OPERAND, value, 'aria-label': label });
  input.addEventListener('input', () => {
    const v = Math.max(0, Math.min(MAX_OPERAND, Math.trunc(Number(input.value) || 0)));
    onChange(v);
  });
  return h('label', { class: 'field' }, h('span', {}, `${label} =`), input);
}
