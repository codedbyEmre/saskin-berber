// The list of languages on the first screen: a button that says "Dil" or "Language", and under it every language by its own name.
import { T, LANG, LANGS, setLang } from './i18n.js';
export function langMenu(button, list) {
  button.textContent = T('Dil'); list.setAttribute('aria-label', T('Dil'));
  for (const [code, name, spoken = true] of LANGS) { const b = document.createElement('button'); b.type = 'button'; b.role = 'menuitemradio'; b.lang = code; b.dataset.lang = code; b.textContent = name; b.setAttribute('aria-checked', code === LANG); if (!spoken) b.setAttribute('aria-disabled', 'true'); /* stays in the list and can be reached, but does nothing */ list.append(b); }
  const items = [...list.children], open = (on, focus = true) => { list.hidden = !on; button.setAttribute('aria-expanded', on); if (!focus) return; (on ? items.find((b) => b.dataset.lang === LANG) : button).focus(); };
  button.addEventListener('click', () => open(list.hidden));
  list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; if (b.dataset.lang === LANG) open(false); else setLang(b.dataset.lang); });
  list.addEventListener('keydown', (e) => { const i = items.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1 + items.length, Home: 0, End: items.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); items[to % items.length].focus(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(false); } else if (e.key === 'Tab') open(false, false); });
  addEventListener('pointerdown', (e) => { if (!list.hidden && !button.parentElement.contains(e.target)) open(false, false); });
}
