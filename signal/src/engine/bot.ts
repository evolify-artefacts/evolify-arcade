/* SIGNAL — les robots. Ils échangent, font leurs signes sur leur portrait et regardent ceux des autres. Rien de payant, rien en ligne. */
import { type Card, gesture, isSquare, mate, rank, same, SIGNS, type State, teamOf } from './rules.ts';
export type Skill = 0 | 1 | 2;
export interface BotAct { p: number; k: 'swap' | 'kems' | 'double' | 'contre' | 'balaye'; give?: Card; take?: Card; team?: number }
/** le meilleur échange, ou rien : on suit la valeur dont on a le plus de cartes, puis celle qui est en double sur la table */
export function plan(h: Card[], mk: Card[], rnd: () => number): { give: Card; take: Card } | null {
  let best: { give: Card; take: Card } | null = null, b = .5;
  for (const take of mk) { const r = rank(take), k = same(h, r); for (const give of h) { const g = same(h, rank(give)); if (rank(give) === r) continue; const v = k * 3 + (same(mk, r) - 1) * 1.500 - (g - 1) * 3 - (g > k ? 9 : 0) + rnd() * .4; if (v > b) { b = v; best = { give, take }; } } }
  return best;
}
/* délai entre deux échanges, coup d'œil d'un adversaire sur un signe, bruit entre deux gestes sans valeur (ms) */
const PACE: [number, number][] = [[1700, 3400], [1000, 2200], [600, 1400]], SPY = [.05, .1, .2], NOISE = [9000, 6500, 5000];
interface Head { at: number; sq: number; look: number; sign: number; say: { t: number; k: 'kems' | 'double' | 'contre'; team: number } | null; stale: number }
export class Bots {
  private H: Head[] = []; private rd = '';
  constructor(public skill: Skill, private rnd: () => number = Math.random) { }
  private span([a, b]: [number, number]) { return a + this.rnd() * (b - a); }
  /** à appeler plusieurs fois par seconde ; rend au plus un geste par robot. auto : les places tenues par un robot */
  tick(S: State, auto: (p: number) => boolean, now: number): BotAct[] {
    if (S.ph !== 'jeu') return []; const N = S.ps.length, key = S.sid + S.rd, out: BotAct[] = [];
    if (this.rd !== key) { this.rd = key; this.H = S.ps.map(() => ({ at: now + 500 + this.span(PACE[this.skill]), sq: 0, look: now + 1000, sign: now + 1500 + this.rnd() * NOISE[this.skill], say: null, stale: 0 })); }
    S.ps.forEach((_, p) => {
      const h = this.H[p], sq = isSquare(S.hands[p]), M = mate(p, N); if (sq && !h.sq) { h.sq = now; h.sign = now + 500 + this.rnd() * 900; } if (!sq) h.sq = 0;
      if (auto(p)) {
        if (h.say && now >= h.say.t) { const s = h.say; h.say = null; if (s.k === 'contre' && S.mute >> p & 1) return; out.push({ p, k: s.k, team: s.team }); return; }
        /* gestes : le vrai signe quand le carré est là, sinon des tics sans valeur */
        if (now >= h.sign) { let g = S.sign[p]; if (!sq) do g = Math.floor(this.rnd() * SIGNS); while (g === S.sign[p] && this.rnd() < .9); gesture(S, p, g); h.sign = now + (sq ? 1900 + this.rnd() * 1300 : NOISE[this.skill] * (.6 + this.rnd())); if (sq) this.seen(S, p, now, auto); }
        if (!sq && !h.say && now >= h.at) { h.at = now + this.span(PACE[this.skill]); const a = plan(S.hands[p], S.mk, this.rnd); if (a) out.push({ p, k: 'swap', ...a }); else out.push({ p, k: 'balaye' }); }
      } else if (sq && now >= h.look) {
        /* un humain a un carré : son signe est dans la pièce, les robots font comme s'ils le voyaient, avec du retard */
        h.look = now + 900; if (now - h.sq < 1100) return; if (auto(M) && this.rnd() < .6) this.tell(M, isSquare(S.hands[M]) && S.cfg.double === 'dit' ? 'double' : 'kems', -1, now, 300 + this.rnd() * 700); this.spies(S, p, now, auto, SPY[this.skill] * .55);
      }
    }); return out;
  }
  private tell(p: number, k: 'kems' | 'double' | 'contre', team: number, now: number, d: number) { const h = this.H[p]; if (!h.say) h.say = { t: now + d, k, team }; }
  private spies(S: State, p: number, now: number, auto: (p: number) => boolean, k: number) { const N = S.ps.length, t = teamOf(p, N); S.ps.forEach((_, q) => { if (teamOf(q, N) !== t && auto(q) && this.rnd() < k) this.tell(q, 'contre', t, now, 500 + this.rnd() * 900); }); }
  private seen(S: State, p: number, now: number, auto: (p: number) => boolean) { const M = mate(p, S.ps.length); if (auto(M) && this.rnd() < .5) this.tell(M, isSquare(S.hands[M]) && S.cfg.double === 'dit' ? 'double' : 'kems', -1, now, 900 + this.rnd() * 1300); this.spies(S, p, now, auto, SPY[this.skill]); }
}
