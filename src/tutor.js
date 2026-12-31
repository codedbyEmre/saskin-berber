// The first customer of a new player: one instruction at a time, chosen by what is going on. No picture here: tools/test-tutor.mjs
import { T } from './i18n.js';
export const LESSONS = {
  ask: T('Önce sor: alttaki “Saç mı, sakal mı?” düğmesine bas.'),
  towel: T('Yüzünde basılı tut: sıcak havlu sakalı yumuşatır.'),
  foam: T('Basılı tutup sakalın üstünde gezdir, her yeri köpükle.'),
  shave: T('Ustura köpükten yavaşça geçsin. Kaşı kalkarsa elini çek!'),
  turn: T('Bir yan bitince başı döner. Oklarla sen de çevirebilirsin.'),
  flame: T('Alevi kulak tüylerine değdirip hemen çek. Bekletirsen yanar!'),
  cologne: T('Son iş: basılı tut, kolonyayı yanaklarına çarp.'),
  day: T('Artık süre işliyor! Söylenenin balonuna dokun ya da çay söyle.'),
};
// s: what flow is at, the ritual going on, the step of the shave, how many are served today, how much of the face is clean (0…1)
export function lesson(s) {
  if (s.served > 0) return s.at === 'ask' || s.at === 'answer' || s.at === 'shave' ? 'day' : null;
  if (s.at === 'ask') return 'ask';
  if (s.at !== 'shave') return null;
  if (s.rite) return s.rite;
  if (s.step === 'foam') return 'foam';
  if (s.step === 'shave') return s.shaved > 0.4 ? 'turn' : 'shave';
  return null;
}
