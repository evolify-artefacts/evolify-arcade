/* SIGNAL — les pavillons. Le vrai code international des signaux maritimes, dessiné une fois, utilisé partout : logo, équipes, dos de cartes, annonces. */
import { type C2, disc, poly } from './paint.ts';
export const B = '#1546d6', R = '#ea1c2c', Y = '#ffd21a', N = '#0b1330', WH = '#ffffff';
/** formes dans un carré de 0 à 1 : ['r', couleur, x, y, l, h] un rectangle, ['p', couleur, points…] un polygone */
type Shape = ['r', string, number, number, number, number] | ['p', string, ...number[]] | ['c', string, number, number, number];
const r = (c: string, x: number, y: number, w: number, h: number): Shape => ['r', c, x, y, w, h], all = (c: string) => r(c, 0, 0, 1, 1);
const T = .13; export const FLAGS: Record<string, Shape[]> = {
  K: [r(Y, 0, 0, .5, 1), r(B, .5, 0, .5, 1)], E: [r(B, 0, 0, 1, .5), r(R, 0, .5, 1, .5)],
  M: [all(B), ['p', WH, 0, 0, T, 0, 1, 1 - T, 1, 1, 1 - T, 1, 0, T], ['p', WH, 1, 0, 1, T, T, 1, 0, 1, 0, 1 - T, 1 - T, 0]], S: [all(WH), r(B, .27, .27, .46, .46)],
  L: [all(Y), r(N, .5, 0, .5, .5), r(N, 0, .5, .5, .5)], T: [r(R, 0, 0, .34, 1), r(WH, .33, 0, .34, 1), r(B, .667, 0, .334, 1)],
  N: [all(WH), ...Array.from({ length: 16 }, (_, i) => i).filter(i => ((i % 4) + (i >> 2)) % 2 === 0).map(i => r(B, i % 4 / 4, (i >> 2) / 4, .25, .25))],
  Y: [all(Y), ...[0, 1, 2, 3, 4].map(i => { const a = i * .4 + .2; return ['p', R, Math.max(0, a - 1), Math.min(1, a), Math.min(1, a), Math.max(0, a - 1), Math.min(1, a + .2), Math.max(0, a - .8), Math.max(0, a - .8), Math.min(1, a + .2)] as Shape; })],
  W: [all(B), r(WH, .2, .2, .6, .6), r(R, .37, .37, .26, .26)], F: [all(WH), ['p', R, .5, 0, 1, .5, .5, 1, 0, .5]], G: Array.from({ length: 6 }, (_, i) => r(i % 2 ? B : Y, i / 6, 0, .1700, 1)),
  Z: [['p', N, 0, 0, .5, .5, 0, 1], ['p', Y, 0, 0, 1, 0, .5, .5], ['p', B, 1, 0, 1, 1, .5, .5], ['p', R, 0, 1, .5, .5, 1, 1]], O: [['p', Y, 0, 0, 1, 1, 0, 1], ['p', R, 0, 0, 1, 0, 1, 1]], I: [all(Y), ['c', N, .5, .5, .27]], U: [all(WH), r(R, 0, 0, .5, .5), r(R, .5, .5, .5, .5)],
};
export const paintFlag = (c: C2, id: string, x: number, y: number, w: number, h: number) => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); for (const s of FLAGS[id]) { if (s[0] === 'r') { c.fillStyle = s[1]; c.fillRect(s[2] * w - .3, s[3] * h - .3, s[4] * w + .6, s[5] * h + .6); } else if (s[0] === 'c') disc(c, s[2] * w, s[3] * h, s[4] * Math.min(w, h), s[1]); else poly(c, (s.slice(2) as number[]).map((v, i) => v * (i % 2 ? h : w)), s[1]); } c.restore(); };
export const flagSvg = (id: string) => FLAGS[id].map(s => s[0] === 'r' ? `<rect x="${s[2] * 60}" y="${s[3] * 60}" width="${s[4] * 60 + .1}" height="${s[5] * 60 + .1}" fill="${s[1]}"/>` : s[0] === 'c' ? `<circle cx="${s[2] * 60}" cy="${s[3] * 60}" r="${s[4] * 60}" fill="${s[1]}"/>` : `<polygon points="${(s.slice(2) as number[]).map(v => +(v * 60).toFixed(2)).join(' ')}" fill="${s[1]}"/>`).join('');
/** les équipes portent un pavillon, et le nom de sa lettre dans l'alphabet radio */
export const TEAMS = [{ f: 'L', n: 'Lima', c: Y }, { f: 'T', n: 'Tango', c: R }, { f: 'N', n: 'November', c: B }, { f: 'Y', n: 'Yankee', c: '#ff7a1a' }];
