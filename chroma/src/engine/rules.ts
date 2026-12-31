/* CHROMA — les règles. Module pur : aucune interface, aucun réseau, aucun hasard caché.
   L'état complet (State) ne quitte jamais l'appareil qui tient la partie. Les autres reçoivent la vue publique (Pub) et leur propre main. */
export type Card = number; export type Fam = 0 | 1 | 2 | 3;
/** valeurs : 0 à 9, puis les pouvoirs. Le Caméléon et le +4 n'ont pas de famille */
export const GEL = 10, TOUR = 11, PLUS = 12, BOUCLIER = 13, AVERSE = 14, TROC = 15, MANEGE = 16, CAMELEON = 17, QUATRE = 18;
export const NFAM = 4, MAXP = 8;
/** toutes les cartes possibles, dans un ordre fixe : le numéro d'une carte suffit à la connaître. f = 4 : sans famille, k : numéro d'exemplaire.
    Les 108 premières sont le paquet d'origine ; viennent ensuite nos ajouts, puis le deuxième paquet */
export const DECK: { f: number; v: number; k: number }[] = []; export const PACK = (() => {
  for (let f = 0; f < 4; f++) { DECK.push({ f, v: 0, k: 0 }); for (let v = 1; v <= 9; v++) for (const k of [0, 1]) DECK.push({ f, v, k }); for (const v of [GEL, TOUR, PLUS]) for (const k of [0, 1]) DECK.push({ f, v, k }); }
  for (const v of [CAMELEON, QUATRE]) for (let k = 0; k < 4; k++) DECK.push({ f: 4, v, k }); for (const v of [BOUCLIER, AVERSE, TROC, MANEGE]) for (let f = 0; f < 4; f++) DECK.push({ f, v, k: 0 }); const n = DECK.length; DECK.push(...DECK.map(c => ({ ...c }))); return n; })();
export const fam = (c: Card) => DECK[c].f, val = (c: Card) => DECK[c].v, isNum = (c: Card) => val(c) <= 9, isWild = (v: number) => v === CAMELEON || v === QUATRE, isPlus = (v: number) => v === PLUS || v === QUATRE;
/** la première carte de cette famille et de cette valeur */
export const cardOf = (f: number, v: number, k = 0) => DECK.findIndex(c => c.f === f && c.v === v && c.k === k);
/** points d'une carte restée en main */
export const worth = (c: Card) => isNum(c) ? val(c) : isWild(val(c)) ? 50 : 20;

export interface Cfg {
  /** la partie */
  hand: number; score: 'pts' | 'bas' | 'cartes'; /** 'pts' : le gagnant marque la valeur des cartes des autres ; 'bas' : chacun garde ses points, le plus bas gagne ; 'cartes' : un point par carte */
  goal: number; /** points à atteindre (par joueur à la table si score = 'cartes') ; 0 : une seule manche */ teams: boolean; clock: number; /** secondes par tour, 0 : sans limite */
  /** piocher */
  first: boolean; /** la première carte agit si c'est un pouvoir */ until: boolean; /** piocher jusqu'à pouvoir jouer */ must: boolean; /** obligé de jouer si on peut */ once: boolean; /** la pioche ne se refait qu'une fois */
  /** les +2 et +4 */
  stack: 0 | 1 | 2; /** répondre : jamais, par le même, par n'importe quel + */ cap: number; /** plafond d'une chaîne, 0 : aucun */ four: 'bluff' | 'strict' | 'libre'; /** +4 : contestable, interdit si on a la famille, ou toujours permis */
  /** la fin de main */
  call: boolean; fine: number; /** cartes piochées si on oublie d'annoncer */ lead: number; /** secondes d'avance pour annoncer avant que les autres puissent contrer */ pure: boolean; /** interdit de finir par un pouvoir */
  /** le paquet : exemplaires par famille, puis en tout */
  packs: 1 | 2; gel: number; tour: number; plus: number; wild: number; quatre: number;
  /** nos ajouts, tous coupés dans la notice */
  pair: boolean; /** poser ensemble des cartes exactement pareilles */ echo: boolean; /** poser ensemble les chiffres identiques */ jump: boolean; /** poser une carte jumelle hors de son tour */ seven: boolean; /** le 7 échange deux mains, le 0 les fait tourner */ shield: boolean; extra: boolean; /** Averse, Troc et Manège */
}
/** le jeu d'origine, sans rien changer */
export const CLASSIC: Cfg = { hand: 7, score: 'pts', goal: 500, teams: false, clock: 0, first: true, until: false, must: false, once: false, stack: 0, cap: 0, four: 'bluff', call: true, fine: 2, lead: 0, pure: false, packs: 1, gel: 2, tour: 2, plus: 2, wild: 4, quatre: 4, pair: false, echo: false, jump: false, seven: false, shield: false, extra: false };
/** notre mode Classique : la notice, plus deux cartes pareilles d'un coup et une seconde d'avance pour annoncer */
export const JEU: Cfg = { ...CLASSIC, pair: true, lead: 1 };
/** les cartes de cette partie */
export const deckFor = (c: Cfg): Card[] => DECK.flatMap((x, i) => { const v = x.v, lim = v <= 9 ? 9 : v === GEL ? c.gel : v === TOUR ? c.tour : v === PLUS ? c.plus : v === CAMELEON ? c.wild : v === QUATRE ? c.quatre : v === BOUCLIER ? +c.shield : +c.extra; return i < PACK * c.packs && x.k < lim ? [i] : []; });
/** on garde toujours de quoi piocher : à beaucoup, la main de départ peut être réduite */
export const handFor = (c: Cfg, n: number) => Math.min(c.hand, Math.floor((deckFor(c).length - 14) / n));
/** ne garde que des réglages valables, d'où qu'ils viennent */
export function okCfg(c: any): Cfg { const D = CLASSIC, i = (k: keyof Cfg, a: number, b: number) => Number.isFinite(c?.[k]) ? Math.max(a, Math.min(b, Math.round(c[k]))) : D[k] as number, b = (k: keyof Cfg) => typeof c?.[k] === 'boolean' ? c[k] as boolean : D[k] as boolean, score = ['pts', 'bas', 'cartes'].includes(c?.score) ? c.score : D.score, four = ['bluff', 'strict', 'libre'].includes(c?.four) ? c.four : D.four;
  return { hand: i('hand', 3, 12), score, goal: i('goal', 0, 2000), teams: b('teams'), clock: i('clock', 0, 120), first: b('first'), until: b('until'), must: b('must'), once: b('once'), stack: i('stack', 0, 2) as 0, cap: i('cap', 0, 40), four, call: b('call'), fine: i('fine', 1, 6), lead: i('lead', 0, 3), pure: b('pure'), packs: i('packs', 1, 2) as 1, gel: i('gel', 0, 2), tour: i('tour', 0, 2), plus: i('plus', 0, 2), wild: i('wild', 0, 4), quatre: i('quatre', 0, 4), pair: b('pair'), echo: b('echo'), jump: b('jump'), seven: b('seven'), shield: b('shield'), extra: b('extra') }; }
export interface Player { id: string; name: string; av: string; bot?: boolean }
export type Phase = 'jeu' | 'score' | 'fin';
/** p : qui agit, q : qui subit, c : cartes visibles de tous, k : combien, f : famille en cours après le coup, j : coup hors tour */
export interface Ev { n: number; t: 'deal' | 'play' | 'draw' | 'gel' | 'tour' | 'plus' | 'bouclier' | 'averse' | 'troc' | 'manege' | 'say' | 'oubli' | 'contest' | 'mix' | 'end'; p: number; q?: number; c?: Card[]; k?: number; f?: number; j?: 1 }
export interface Res { w: number; /** cartes restantes par joueur */ left: number[]; /** ce que le gagnant marque */ pts: number; /** ce que chacun ajoute à son score */ add: number[]; stuck?: boolean }
/** fam vaut 4 quand la première carte est un Caméléon : le premier joueur choisit la famille. dc : la carte tout juste piochée, seule jouable. four : qui a posé le +4, et s'il a bluffé */
export interface State { sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; dir: 1 | -1; hands: Card[][]; deck: Card[]; disc: Card[]; fam: number; pen: number; drew: boolean; dc: Card; four: { p: number; lie: boolean } | null; idle: number; dry: boolean; said: number; risk: number; mix: number; sc: number[]; first: number; res: Res | null; n: number; ev: Ev[] }
export type Act = { k: 'play'; p: number; c: Card[]; f?: number; q?: number } | { k: 'draw'; p: number } | { k: 'pass'; p: number } | { k: 'say'; p: number } | { k: 'catch'; p: number } | { k: 'pick'; p: number; f: number } | { k: 'contest'; p: number };
export type Rng = () => number;
export const strong: Rng = () => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; };
export function shuffle<T>(a: T[], r: Rng): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const mod = (x: number, n: number) => ((x % n) + n) % n;
/** en équipes, les partenaires se font face */
export const canTeam = (n: number) => n >= 4 && n % 2 === 0;
export const mates = (S: { cfg: Cfg; ps: Player[] }, a: number, b: number) => a === b || (S.cfg.teams && canTeam(S.ps.length) && mod(a - b, S.ps.length / 2) === 0);

/* ——— ce qu'on a le droit de poser ——— */
/** le strict nécessaire pour juger un coup : la même fonction sert à l'hôte, à l'écran et aux robots */
export interface Sit { cfg: Cfg; fam: number; pen: number; top: Card; /** la seule carte permise après avoir pioché, sinon -1 */ only: Card }
/** a-t-on le droit de poser un +4 sans bluffer ? */
export const honest = (s: Sit, hand: Card[]) => !hand.some(x => fam(x) === s.fam);
export function playable(s: Sit, hand: Card[], c: Card): boolean {
  const v = val(c); if (s.fam > 3 || (s.only >= 0 && c !== s.only) || (s.cfg.pure && hand.length === 1 && !isNum(c))) return false;
  if (s.pen) return v === BOUCLIER || (isPlus(v) && s.cfg.stack > 0 && (!s.cfg.cap || s.pen < s.cfg.cap) && (s.cfg.stack === 2 || v === val(s.top)));
  return v === CAMELEON || (v === QUATRE ? s.cfg.four !== 'strict' || honest(s, hand) : fam(c) === s.fam || v === val(s.top));
}
export const isTwin = (s: Sit, hand: Card[], c: Card) => s.cfg.jump && !s.pen && s.fam < 4 && fam(c) < 4 && val(c) === val(s.top) && fam(c) === fam(s.top) && !(s.cfg.pure && hand.length === 1 && !isNum(c));
/** x et c se posent-elles d'un même geste ? Écho : même chiffre. Doublé : même carte, chiffre, Gel, Demi-tour ou +2 */
const goes = (s: Sit, c: Card, x: Card) => x === c || (!s.pen && s.only < 0 && val(x) === val(c) && ((s.cfg.echo && isNum(c)) || (s.cfg.pair && val(c) <= PLUS && fam(x) === fam(c))));
/** les cartes de la main qu'on peut poser avec c */
export const echoes = (s: Sit, hand: Card[], c: Card) => hand.filter(x => goes(s, c, x));
/** l'ordre compte : la première doit aller sur la pile, la dernière donne la famille */
export function legal(s: Sit, hand: Card[], c: Card[]): boolean {
  if (!c.length || new Set(c).size !== c.length || c.some(x => !hand.includes(x))) return false; if (!playable(s, hand, c[0])) return false;
  return c.every(x => goes(s, c[0], x)) && !(s.cfg.pure && c.length === hand.length && !isNum(c[0]));
}
/** peut-on finir le coup avec une seule carte ? c'est là qu'il faut dire Chroma */
export const nearOne = (s: Sit, hand: Card[]) => hand.some(c => playable(s, hand, c) && (hand.length === 2 || (hand.length > 2 && echoes(s, hand, c).length >= hand.length - 1)));
/** cette carte demande-t-elle de choisir quelqu'un ? */
export const wantsWho = (cfg: Cfg, c: Card) => val(c) === TROC || (cfg.seven && val(c) === 7);
const freeDraw = (s: Sit, h: Card[]) => s.pen > 0 || !s.cfg.must || !h.some(c => playable(s, h, c));

/* ——— la partie ——— */
const KEEP = 24, emit = (S: State, e: Omit<Ev, 'n'>) => { S.ev.push({ n: ++S.n, ...e }); if (S.ev.length > KEEP) S.ev.splice(0, S.ev.length - KEEP); };
export const sit = (S: State): Sit => ({ cfg: S.cfg, fam: S.fam, pen: S.pen, top: S.disc[S.disc.length - 1], only: S.drew ? S.dc : -1 });
export function create(ps: Player[], cfg: Cfg, r: Rng = strong, sid = Math.random().toString(36).slice(2, 10)): State {
  const S: State = { sid, cfg: { ...cfg, hand: handFor(cfg, ps.length), teams: cfg.teams && canTeam(ps.length) }, ps, rd: 0, ph: 'jeu', turn: 0, dir: 1, hands: [], deck: [], disc: [], fam: 0, pen: 0, drew: false, dc: -1, four: null, idle: 0, dry: false, said: 0, risk: -1, mix: 0, sc: ps.map(() => 0), first: Math.floor(r() * ps.length), res: null, n: 0, ev: [] }; deal(S, r); return S;
}
function deal(S: State, r: Rng) {
  const N = S.ps.length; S.rd++; S.ph = 'jeu'; S.res = null; S.dir = 1; S.pen = 0; S.drew = false; S.dc = -1; S.four = null; S.idle = 0; S.dry = false; S.said = 0; S.risk = -1; S.mix = 0; S.deck = shuffle(deckFor(S.cfg), r); S.hands = S.ps.map(() => S.deck.splice(-S.cfg.hand));
  /* un +4 retourné repart dans la pioche ; les autres pouvoirs du jeu d'origine agissent sur le premier joueur */
  const first = S.first, giver = mod(first - 1, N), fits = (c: Card) => isNum(c) || (S.cfg.first && [GEL, TOUR, PLUS, CAMELEON].includes(val(c))); let i = S.deck.length - 1; while (!fits(S.deck[i])) i--; S.disc = S.deck.splice(i, 1); const c = S.disc[0], v = val(c); S.fam = fam(c); S.turn = first; S.first = (first + 1) % N; emit(S, { t: 'deal', p: first, c: [c], f: S.fam });
  if (v === GEL) { emit(S, { t: 'gel', p: giver, q: first }); step(S); } else if (v === TOUR) { S.dir = -1; emit(S, { t: 'tour', p: giver, k: -1 }); S.turn = giver; } else if (v === PLUS) { emit(S, { t: 'plus', p: giver, q: first, k: 2 }); suffer(S, first, 2, r); step(S); }
}
/** pioche subie : un +2, un +4, ou toute une chaîne */
const suffer = (S: State, p: number, k: number, r: Rng) => { emit(S, { t: 'draw', p, k: take(S, p, k, r), q: 1 }); S.pen = 0; };
export function next(S: State, r: Rng = strong) { if (S.ph !== 'score') return false; deal(S, r); return true; }
const step = (S: State, k = 1) => { S.turn = mod(S.turn + S.dir * k, S.ps.length); S.drew = false; S.dc = -1; };
function take(S: State, p: number, k: number, r: Rng): number { let got = 0; for (; got < k; got++) { if (!S.deck.length) { if (S.disc.length < 2 || (S.cfg.once && S.mix)) { S.dry = true; break; } S.mix++; const top = S.disc.pop()!; S.deck = shuffle(S.disc, r); S.disc = [top]; emit(S, { t: 'mix', p }); } S.hands[p].push(S.deck.pop()!); } S.said &= ~(1 << p); if (S.risk === p) S.risk = -1; return got; }
export function can(S: State, a: Act): boolean {
  const p = a.p; if (S.ph !== 'jeu' || !(p >= 0 && p < S.ps.length)) return false; const h = S.hands[p], s = sit(S), mine = S.turn === p;
  if (a.k === 'catch') return S.cfg.call && S.risk >= 0 && !mates(S, p, S.risk); if (a.k === 'say') return S.cfg.call && (S.risk === p || (mine && !(S.said >> p & 1) && nearOne(s, h)));
  if (a.k === 'pick') return mine && S.fam > 3 && okFam(a.f); if (S.fam > 3) return false; if (a.k === 'contest') return mine && !!S.four && S.pen > 0;
  if (a.k === 'draw') return mine && !S.drew && freeDraw(s, h); if (a.k === 'pass') return mine && S.drew && !S.cfg.must;
  if (!mine) return a.c.length === 1 && h.includes(a.c[0]) && !S.drew && isTwin(s, h, a.c[0]) && target(S, a); return legal(s, h, a.c) && target(S, a);
}
const okFam = (f?: number) => Number.isInteger(f) && f! >= 0 && f! < NFAM;
/** le Caméléon et le +4 demandent une famille, le Troc quelqu'un */
const target = (S: State, a: Act & { k: 'play' }) => { const c = a.c[a.c.length - 1]; if (isWild(val(c))) return okFam(a.f); if (wantsWho(S.cfg, c)) return a.c.length === S.hands[a.p].length || (Number.isInteger(a.q) && a.q! >= 0 && a.q! < S.ps.length && a.q !== a.p); return true; };
export function act(S: State, a: Act, r: Rng = strong): boolean { if (!can(S, a)) return false; move(S, a, r); if (S.ph === 'jeu' && S.dry && S.cfg.once) finish(S, -1); return true; }
function move(S: State, a: Act, r: Rng) {
  const p = a.p, N = S.ps.length;
  if (a.k === 'say') { S.said |= 1 << p; if (S.risk === p) S.risk = -1; emit(S, { t: 'say', p }); return; }
  if (a.k === 'catch') { const q = S.risk; emit(S, { t: 'oubli', p, q, k: take(S, q, S.cfg.fine, r) }); return; }
  if (a.k === 'pick') { S.fam = a.f; S.n++; return; }
  S.risk = -1; const four = S.four; S.four = null;
  if (a.k === 'contest') { const q = four!.p, k = S.pen; if (four!.lie) { emit(S, { t: 'contest', p, q, k: take(S, q, k, r), f: 1 }); S.pen = 0; } else { emit(S, { t: 'contest', p, q, k: take(S, p, k + 2, r), f: 0 }); S.pen = 0; step(S); } return; }
  if (a.k === 'pass') { S.said &= ~(1 << p); S.n++; /* sans ce numéro, les autres téléphones croiraient n'avoir rien manqué */ step(S); return; }
  if (a.k === 'draw') {
    if (S.pen) { suffer(S, p, S.pen, r); step(S); return; } let k = 0; const h = S.hands[p], good = () => playable({ ...sit(S), only: h[h.length - 1] }, h, h[h.length - 1]);
    do { const g = take(S, p, 1, r); if (!g) break; k += g; } while (S.cfg.until && !good()); emit(S, { t: 'draw', p, k }); if (k && good()) { S.idle = 0; S.drew = true; S.dc = h[h.length - 1]; return; }
    /* plus aucune carte à piocher et personne ne peut jouer : la manche s'arrête */
    S.idle = k ? 0 : S.idle + 1; step(S); if (S.idle >= N) finish(S, -1); return;
  }
  const h = S.hands[p], c = a.c, last = c[c.length - 1], v = val(last), j = S.turn !== p, said = S.said >> p & 1, lie = !S.pen && S.fam < 4 && !honest(sit(S), h); S.idle = 0; S.turn = p; S.hands[p] = h.filter(x => !c.includes(x)); S.disc.push(...c); S.fam = isWild(v) ? a.f! : fam(last); emit(S, { t: 'play', p, c: [...c], f: S.fam, ...(j ? { j: 1 as const } : {}) });
  const nx = mod(p + S.dir, N), more = () => { const k = S.pen + (v === PLUS ? 2 : 4) * c.length; return S.cfg.cap ? Math.min(Math.max(S.cfg.cap, S.pen), k) : k; }; let hop = 1;
  /* finir par un +2 ou un +4 : le suivant pioche avant qu'on compte */
  if (!S.hands[p].length) { if (isPlus(v)) { const k = more(); emit(S, { t: 'plus', p, q: nx, k }); suffer(S, nx, k, r); } finish(S, p); return; }
  /* en Doublé, chaque carte agit : deux Gel arrêtent deux joueurs, deux Demi-tour s'annulent */
  if (v === GEL) { for (let i = 0; i < c.length; i++) emit(S, { t: 'gel', p, q: mod(p + S.dir * (1 + i), N) }); hop = N === 2 ? 2 : 1 + c.length; } else if (v === TOUR) { for (let i = 0; i < c.length; i++) { S.dir = -S.dir as 1 | -1; emit(S, { t: 'tour', p, k: S.dir }); } if (N === 2) hop = 2; }
  else if (isPlus(v)) { S.pen = more(); emit(S, { t: 'plus', p, q: nx, k: S.pen }); if (v === QUATRE && S.cfg.four === 'bluff') S.four = { p, lie }; else if (!S.cfg.stack && !S.cfg.shield) { suffer(S, nx, S.pen, r); hop = 2; } }
  else if (v === BOUCLIER && S.pen) { emit(S, { t: 'bouclier', p, k: S.pen }); S.pen = 0; }
  else if (v === AVERSE) { let k = 0; for (let q = 0; q < N; q++) if (!mates(S, p, q)) k = Math.max(k, take(S, q, 1, r)); emit(S, { t: 'averse', p, k }); }
  const swap = wantsWho(S.cfg, last), turn = v === MANEGE || (S.cfg.seven && v === 0);
  if (swap) { const q = a.q!; [S.hands[p], S.hands[q]] = [S.hands[q], S.hands[p]]; S.said = 0; emit(S, { t: 'troc', p, q }); } else if (turn) { const o = S.hands; S.hands = o.map((_, i) => o[mod(i - S.dir, N)]); S.said = 0; emit(S, { t: 'manege', p, k: S.dir }); }
  /* une main reçue d'un autre n'a pas à être annoncée */
  if (S.hands[p].length === 1 && S.cfg.call && !swap && !turn && !said) S.risk = p; else if (S.hands[p].length > 1) S.said &= ~(1 << p); step(S, hop);
}
/** le gagnant vide sa main. S'il n'y a plus rien à piocher, la plus petite main gagne. Trois façons de compter, voir Cfg.score */
function finish(S: State, w: number) {
  const left = S.hands.map(h => h.length), stuck = w < 0, C = S.cfg, P = S.ps; if (stuck) { const m = Math.min(...left); w = S.turn; while (left[w] !== m) w = mod(w + S.dir, P.length); }
  const v = S.hands.map(h => C.score === 'cartes' ? h.length : h.reduce((s, c) => s + worth(c), 0)), sum = (f: (q: number) => boolean) => v.reduce((s, x, q) => s + (f(q) ? x : 0), 0), pts = sum(q => !mates(S, w, q)), add = P.map((_, i) => C.score === 'bas' ? sum(q => mates(S, i, q)) : mates(S, w, i) ? pts : 0);
  S.sc = S.sc.map((s, q) => s + add[q]); S.risk = -1; S.pen = 0; S.four = null; S.drew = false; S.dc = -1; if (S.fam > 3) S.fam = 0; S.res = { w, left, pts, add, ...(stuck ? { stuck } : {}) }; S.ph = !goal(S) || Math.max(...S.sc) >= goal(S) ? 'fin' : 'score'; emit(S, { t: 'end', p: w, k: pts });
}

/* ——— la vue publique ——— */
export interface Pub { sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; dir: 1 | -1; nc: number[]; dk: number; top: Card[]; fam: number; pen: number; drew: boolean; /** qui a posé le +4 qu'on peut contester, sinon -1 */ four: number; said: number; risk: number; sc: number[]; res: Res | null; hands: Card[][] | null; n: number; ev: Ev[] }
export const pub = (S: State, evs = 12): Pub => ({ sid: S.sid, cfg: S.cfg, ps: S.ps, rd: S.rd, ph: S.ph, turn: S.turn, dir: S.dir, nc: S.hands.map(h => h.length), dk: S.deck.length, top: S.disc.slice(-4), fam: S.fam, pen: S.pen, drew: S.drew, four: S.four ? S.four.p : -1, said: S.said, risk: S.risk, sc: [...S.sc], res: S.res, hands: S.ph === 'jeu' ? null : S.hands.map(h => [...h]), n: S.n, ev: S.ev.slice(-evs) });
export const psit = (P: Pub, dc: Card = -1): Sit => ({ cfg: P.cfg, fam: P.fam, pen: P.pen, top: P.top[P.top.length - 1], only: P.drew ? dc : -1 });
/** la même vérification que can(), avec ce que ce téléphone a le droit de savoir */
export function canPub(P: Pub, h: Card[], a: Act, dc: Card = -1): boolean {
  if (P.ph !== 'jeu') return false; const p = a.p, mine = P.turn === p, s = psit(P, mine ? dc : -1); if (a.k === 'catch') return P.cfg.call && P.risk >= 0 && !mates(P, p, P.risk); if (a.k === 'say') return P.cfg.call && (P.risk === p || (mine && !(P.said >> p & 1) && nearOne(s, h)));
  if (a.k === 'pick') return mine && P.fam > 3; if (P.fam > 3) return false; if (a.k === 'contest') return mine && P.four >= 0;
  if (a.k === 'draw') return mine && !P.drew && freeDraw(s, h); if (a.k === 'pass') return mine && P.drew && !P.cfg.must; return mine ? legal(s, h, a.c) : a.c.length === 1 && h.includes(a.c[0]) && !P.drew && isTwin(s, h, a.c[0]);
}
/** points à atteindre */
export const goal = (P: { cfg: Cfg; ps: Player[] }) => P.cfg.goal * (P.cfg.score === 'cartes' ? P.ps.length : 1);
/** équipes ou joueurs classés, meilleurs d'abord */
export function ranking(P: { cfg: Cfg; ps: Player[]; sc: number[] }): { m: number[]; s: number }[] { const g: { m: number[]; s: number }[] = [], done = new Set<number>(); P.ps.forEach((_, i) => { if (done.has(i)) return; const m = P.ps.map((_, q) => q).filter(q => mates(P, i, q)); m.forEach(q => done.add(q)); g.push({ m, s: P.sc[i] }); }); return g.sort((a, b) => P.cfg.score === 'bas' ? a.s - b.s : b.s - a.s); }
