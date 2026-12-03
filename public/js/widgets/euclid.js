// Lesson 5 — extended Euclid: find d with e·d ≡ 1 (mod φ).
import { h, clear } from '../ui.js';
import { egcd } from '../rsa.js';
import { t, rich } from '../i18n.js';

const PRESETS = [
  { label: 'e = 17', e: 17, phi: 3120 },
  { label: 'e = 65537', e: 65537, phi: 3120 },
  { label: 'e = 4', e: 4, phi: 3120 },
];

export function mount(root) {
  const state = { e: 17, phi: 3120 };
  const eIn = numIn(state.e, 'e', (v) => { state.e = v; render(); });
  const phiIn = numIn(state.phi, 'φ', (v) => { state.phi = v; render(); });
  const body = h('div', { class: 'euclid-body' });

  root.append(
    h('p', { class: 'hint' }, t('eu.hint')),
    h('div', { class: 'row' }, eIn.label, phiIn.label),
    h(
      'div',
      { class: 'chips' },
      PRESETS.map((p) =>
        h('button', {
          class: 'chip', type: 'button', onclick: () => {
            state.e = p.e;
            state.phi = p.phi;
            eIn.input.value = p.e;
            phiIn.input.value = p.phi;
            render();
          },
        }, p.label),
      ),
    ),
    body,
  );

  function render() {
    clear(body);
    const e = BigInt(state.e);
    const phi = BigInt(state.phi);
    if (e < 2n || phi < 2n) {
      body.append(h('p', { class: 'muted' }, t('eu.range')));
      return;
    }
    const { g, y, rows } = egcd(phi, e);
    const last = rows.length - 2; // the row whose remainder is gcd(φ, e)

    body.append(
      h(
        'table',
        { class: 'calc' },
        h('thead', {}, h('tr', {}, ['eu.th.q', 'eu.th.r', 'eu.th.s', 'eu.th.t'].map((k) => h('th', {}, t(k))))),
        h(
          'tbody',
          {},
          rows.map((row, i) =>
            h(
              'tr',
              { class: i === last ? 'total' : '' },
              h('td', {}, row.q === null ? '—' : String(row.q)),
              h('td', {}, String(row.r)),
              h('td', {}, String(row.s)),
              h('td', {}, String(row.t)),
            ),
          ),
        ),
      ),
      h('p', { class: 'muted small' }, t('eu.cols')),
    );

    if (g !== 1n) {
      body.append(h('p', { class: 'bad' }, rich(t('eu.noInv'), { e: state.e, phi: state.phi, g: String(g) })));
      return;
    }
    const d = ((y % phi) + phi) % phi;
    const k = (e * d - 1n) / phi;
    body.append(
      h('div', { class: 'calcbox' },
        h('p', {}, rich(t('eu.result'), { d: String(d) })),
        h('p', { class: 'muted small' }, rich(t('eu.check'), { e: state.e, d: String(d), ed: String(e * d), k: String(k), phi: state.phi })),
      ),
    );
  }

  render();
}

function numIn(value, name, onChange) {
  const input = h('input', { class: 'numin wide', type: 'number', min: 2, value, 'aria-label': name });
  input.addEventListener('input', () => onChange(Math.max(2, Math.trunc(Number(input.value) || 2))));
  return { input, label: h('label', { class: 'field' }, h('span', {}, `${name} =`), input) };
}
