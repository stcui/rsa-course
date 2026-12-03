// Lesson 6 — encrypt each byte with (n, e), decrypt with d, and see why it comes back.
import { h, clear } from '../ui.js';
import { DEMO, encrypt, decrypt } from '../rsa.js';
import { t, tn, rich } from '../i18n.js';

const MAX_ROWS = 12;

export function mount(root, store) {
  const K = DEMO;
  const state = { m: 65 };

  const body = h('div', { class: 'enc-body' });
  const freeOut = h('div', { class: 'calcbox' });
  const mIn = h('input', { class: 'numin wide', type: 'number', min: 0, max: Number(K.n) - 1, value: state.m, 'aria-label': 'm' });
  mIn.addEventListener('input', () => {
    state.m = Math.max(0, Math.min(Number(K.n) - 1, Math.trunc(Number(mIn.value) || 0)));
    renderFree();
  });

  root.append(
    h('p', { class: 'hint' }, t('en.hint')),
    h('p', { class: 'formula' }, `c = m^e mod ${K.n}  (e = ${K.e})      m = c^d mod ${K.n}  (d = ${K.d})`),
    body,
    h('h4', {}, t('en.freeTitle')),
    h('label', { class: 'field' }, h('span', {}, 'm ='), mIn),
    freeOut,
    h('p', { class: 'muted small' }, rich(t('en.why'), { e: K.e, d: K.d, n: K.n })),
  );

  function renderFree() {
    clear(freeOut);
    const m = BigInt(state.m);
    const c = encrypt(m, K);
    const back = decrypt(c, K);
    freeOut.append(
      h('p', {}, rich(t('en.freeLine'), { m: state.m, c: String(c), back: String(back) })),
      h('p', { class: back === m ? 'good' : 'bad' }, back === m ? t('en.freeOk') : t('en.freeBad')),
    );
  }

  function render(s) {
    clear(body);
    if (!s.bytes.length) {
      body.append(h('p', { class: 'muted' }, t('ui.typeSomething')));
    } else {
      const rows = [...s.bytes].map((b) => {
        const m = BigInt(b);
        const c = encrypt(m, K);
        const back = decrypt(c, K);
        return { m, c, back };
      });
      const shown = rows.slice(0, MAX_ROWS);
      const allOk = rows.every((r) => r.back === r.m);
      body.append(
        h(
          'table',
          { class: 'calc' },
          h('thead', {}, h('tr', {}, ['en.th.m', 'en.th.c', 'en.th.back', 'en.th.ok'].map((k) => h('th', {}, t(k))))),
          h(
            'tbody',
            {},
            shown.map((r) =>
              h('tr', {},
                h('td', {}, String(r.m)),
                h('td', {}, String(r.c)),
                h('td', {}, String(r.back)),
                h('td', { class: r.back === r.m ? 'good' : 'bad' }, r.back === r.m ? '✓' : '✗'),
              ),
            ),
          ),
        ),
        rows.length > MAX_ROWS ? h('p', { class: 'muted small' }, t('ui.more', { n: MAX_ROWS, total: rows.length })) : null,
        h('p', { class: allOk ? 'good' : 'bad' }, rich(t(allOk ? 'en.allOk' : 'en.someBad'), { n: tn('unit.byte', rows.length) })),
      );
    }
    renderFree();
  }

  store.subscribe(render);
}
