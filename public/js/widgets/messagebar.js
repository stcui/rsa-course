import { store } from '../store.js';
import { tn } from '../i18n.js';

const SHOWN = 16;

export function mount(root) {
  const input = root.querySelector('#msg');
  const count = root.querySelector('#bytecount');
  const nums = root.querySelector('#nums');

  input.addEventListener('input', () => store.set(input.value));

  // Page-level listener: survives language changes (widgets are re-mounted, this is not).
  store.subscribe(
    (s) => {
      if (input.value !== s.message) input.value = s.message;
      count.textContent = tn('unit.byte', s.bytes.length);
      const list = [...s.bytes].slice(0, SHOWN).join(' ');
      nums.textContent = s.bytes.length > SHOWN ? `${list} …` : list;
    },
    { persistent: true },
  );

  store.set(input.value || 'Meet me at noon');
}
