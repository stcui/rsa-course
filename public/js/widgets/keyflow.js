// Lesson 1 — Alice encrypts with Bob's public key; only Bob's private key undoes it.
import { h, clear } from '../ui.js';
import { DEMO, encrypt, modPow } from '../rsa.js';
import { t, tn, rich } from '../i18n.js';

const MAX = 16;

export function mount(root, store) {
  const K = DEMO;
  let usePrivate = true;

  const keys = h(
    'div',
    { class: 'keycards' },
    h('div', { class: 'keycard pub' }, h('span', { class: 'lbl' }, t('kf.pub')), h('code', {}, t('kf.pubCard', { n: K.n, e: K.e }))),
    h('div', { class: 'keycard priv' }, h('span', { class: 'lbl' }, t('kf.priv')), h('code', {}, t('kf.privCard', { n: K.n, d: K.d }))),
  );
  const body = h('div', { class: 'kf-body' });
  root.append(h('p', { class: 'hint' }, t('kf.hint')), keys, body);

  function render(s) {
    clear(body);
    if (!s.bytes.length) {
      body.append(h('p', { class: 'muted' }, t('ui.typeSomething')));
      return;
    }
    const msg = [...s.bytes].map(BigInt);
    const cts = msg.map((m) => encrypt(m, K));
    const exp = usePrivate ? K.d : K.e;
    const got = cts.map((c) => modPow(c, exp, K.n));
    const intact = got.every((g, i) => g === msg[i]);
    const shown = Math.min(cts.length, MAX);
    const decodedText = new TextDecoder().decode(Uint8Array.from(got, (g) => Number(g) & 0xff));

    const btnPriv = h(
      'button',
      { class: `btn${usePrivate ? ' primary' : ''}`, type: 'button', 'aria-pressed': String(usePrivate), onclick: () => { usePrivate = true; render(store); } },
      t('kf.usePriv'),
    );
    const btnPub = h(
      'button',
      { class: `btn${usePrivate ? '' : ' primary'}`, type: 'button', 'aria-pressed': String(!usePrivate), onclick: () => { usePrivate = false; render(store); } },
      t('kf.usePub'),
    );

    body.append(
      h('h4', {}, t('kf.step1')),
      h(
        'div',
        { class: 'pairs' },
        [...Array(shown)].map((_, i) =>
          h('div', { class: 'pair' }, h('span', { class: 'pt' }, String(s.bytes[i])), h('span', { class: 'arr' }, '→'), h('span', { class: 'ct' }, String(cts[i]))),
        ),
      ),
      shown < cts.length ? h('p', { class: 'muted small' }, t('ui.more', { n: shown, total: cts.length })) : null,
      h('h4', {}, t('kf.step2')),
      h('code', { class: 'wire' }, cts.slice(0, MAX).join(' ') + (cts.length > MAX ? ' …' : '')),
      h('h4', {}, t('kf.step3')),
      h('div', { class: 'row' }, btnPriv, btnPub),
      h('p', { class: 'stat' }, t(usePrivate ? 'kf.noteD' : 'kf.noteE')),
      intact
        ? h('p', { class: 'good' }, rich(t('kf.ok'), { text: decodedText }))
        : h('p', { class: 'bad' }, rich(t('kf.bad'), { nums: got.slice(0, MAX).join(' ') })),
      h('p', { class: 'muted small' }, tn('unit.byte', cts.length)),
    );
  }

  store.subscribe(render);
}
