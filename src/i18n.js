// Which language the shop speaks. Turkish is the game's own; English is looked up by the Turkish sentence (src/en.js).
// The customers' own lines have a file of their own (lines.en.js). tools/test-english.mjs looks for anything left over.
import WORDS from './en.js';
const here = typeof location === 'undefined' ? null : location; /* no page: the tests, and they speak Turkish */
export const LANGS = [['tr', 'Türkçe'], ['en', 'English'], ['trr', 'Taushiro', false]]; /* each under its own name, whichever one is spoken; false: on the list, not spoken yet */
export const LANG = here && (new URLSearchParams(here.search).get('lang') || localStorage.getItem('dil')) === 'en' ? 'en' : 'tr', EN = LANG === 'en';
export const T = (s, ...a) => { let t = s; if (EN) { if (WORDS[s] === undefined) (window.__misses ??= []).push(s); else t = WORDS[s]; } return a.length ? t.replace(/\{(\d)\}/g, (_, i) => a[i]) : t; };
// everything already written in the page itself
export function translate(root) {
  if (!EN) return; const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const s = n.nodeValue.trim(); if (/\p{L}{2}/u.test(s) && !n.parentElement.closest('script, style')) n.nodeValue = n.nodeValue.replace(s, T(s)); }
  for (const e of root.querySelectorAll('[aria-label], [alt]')) for (const a of ['aria-label', 'alt']) if (e.getAttribute(a)) e.setAttribute(a, T(e.getAttribute(a)));
  document.documentElement.lang = 'en';
}
export function setLang(l) { localStorage.setItem('dil', l); const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u); }
