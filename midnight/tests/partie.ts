/* joue une partie entière avec les joueurs simples ; sert aux essais et au réglage de l'équilibre */
import { act, type Cfg, create, living, next, nightReady, type Player, pub, secret, type State, type Winner } from '../src/engine/rules.ts'; import { decide, type Memory, speak } from '../src/engine/bot.ts';
export const gens = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Joueur ' + i, av: '' }));
export const alea = (g: number) => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function partie(n: number, cfg: Cfg, r: () => number, watch?: (S: State) => void): { win: Winner; S: State } {
  const S = create(gens(n), cfg, undefined, false, r), M: Memory = { says: [], outs: [], salt: r() * 99 }; let day = '', step = 0;
  while (S.ph !== 'end') { if (step++ > 4000) throw new Error('partie sans fin ' + S.ph + ' ' + JSON.stringify({ n: S.night, r: S.roles.join(''), a: living(S), love: S.love, mute: S.mute.map(Number).join(''), cap: S.cap, b: S.cfg.b, l: S.log.slice(-8) })); watch?.(S); const P = pub(S);
    if (S.ph === 'day' && day !== S.night + '') { day = S.night + ''; for (let i = 0; i < 2; i++) for (const p of living(S).sort(() => r() - .5)) { const s = speak(P, secret(S, p), p, M, r); if (s) { M.says = M.says.filter(x => !(x.p === s.p && x.night === s.night)); M.says.push(s); } } }
    if (['dawn', 'dusk'].includes(S.ph)) { if (S.ph === 'dusk' && !S.el) M.outs.push({ p: S.out!.p, votes: S.out!.votes }); next(S, r); continue; } let moved = false;
    const w = S.ph === 'bell' ? [S.bell!.p] : S.ps.map((_, i) => i); for (const p of w) { const ph = S.ph as string, a = decide(pub(S), secret(S, p), p, M, r); if (a && act(S, a, r)) moved = true; if (S.ph !== ph) break; }
    if ((S.ph === 'night' && nightReady(S) !== 'non' && !moved) || (S.ph === 'bell' && S.bell!.q !== -1) || !moved) next(S, r);
  } watch?.(S); return { win: S.end!.win, S };
}
