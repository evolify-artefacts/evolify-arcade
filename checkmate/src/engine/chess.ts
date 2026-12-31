/* CHECKMATE — les règles.
   Aucune dépendance, aucun accès à l'écran : ce fichier peut servir tel quel ailleurs.
   Cases : 0 = a1, 7 = h1, 63 = h8. Pièces : positif = blancs, négatif = noirs. */
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export type Side = 1 | -1;
export type Flag = '' | 'ep' | 'double' | 'oo' | 'ooo';
export interface Move {
  from: number;
  /** case d'arrivée ; pour un roque, la case de la TOUR (convention Chess960) */
  to: number;
  piece: number; capt: number; promo: number; flag: Flag;
}
export interface Position {
  b: Int8Array; turn: Side;
  /** cases des tours qui peuvent encore roquer : [blanc petit, blanc grand, noir petit, noir grand], -1 sinon */
  rooks: [number, number, number, number];
  ep: number; half: number; full: number;
}

const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const DI = [[1, 1], [1, -1], [-1, -1], [-1, 1]], OR = [[1, 0], [0, 1], [-1, 0], [0, -1]], AL = [...DI, ...OR];
export const file = (s: number) => s & 7, rank = (s: number) => s >> 3;
export const name = (s: number) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
export const square = (n: string) => n.charCodeAt(0) - 97 + (n.charCodeAt(1) - 49) * 8;

/* rayons et sauts précalculés */
const hop = (d: number[][]) => Array.from({ length: 64 }, (_, s) => d.map(([x, y]) => [file(s) + x, rank(s) + y]).filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8).map(([x, y]) => y * 8 + x));
const ray = (d: number[][]) => Array.from({ length: 64 }, (_, s) => d.map(([x, y]) => { const r: number[] = []; let f = file(s) + x, k = rank(s) + y; while (f >= 0 && f < 8 && k >= 0 && k < 8) { r.push(k * 8 + f); f += x; k += y; } return r; }));
const N_TO = hop(KN), K_TO = hop(AL), B_RAY = ray(DI), R_RAY = ray(OR);

export function attacked(b: Int8Array, s: number, by: Side): boolean {
  const f = file(s), r = rank(s) - by;
  if (r >= 0 && r < 8) { if (f > 0 && b[r * 8 + f - 1] === P * by) return true; if (f < 7 && b[r * 8 + f + 1] === P * by) return true; }
  for (const t of N_TO[s]) if (b[t] === N * by) return true;
  for (const t of K_TO[s]) if (b[t] === K * by) return true;
  for (const l of B_RAY[s]) for (const t of l) { const p = b[t]; if (p) { if (p === B * by || p === Q * by) return true; break; } }
  for (const l of R_RAY[s]) for (const t of l) { const p = b[t]; if (p) { if (p === R * by || p === Q * by) return true; break; } }
  return false;
}
export const kingOf = (p: Position, c: Side) => p.b.indexOf(K * c);
export const inCheck = (p: Position, c: Side = p.turn) => attacked(p.b, kingOf(p, c), -c as Side);
export const clone = (p: Position): Position => ({ b: p.b.slice(), turn: p.turn, rooks: [...p.rooks], ep: p.ep, half: p.half, full: p.full });

/** cases finales du roi et de la tour lors d'un roque, quel que soit leur départ */
export const castleSquares = (c: Side, flag: Flag) => { const r = c === 1 ? 0 : 56; return flag === 'oo' ? { king: r + 6, rook: r + 5 } : { king: r + 2, rook: r + 3 }; };

export function play(p: Position, m: Move): Position {
  const n = clone(p), c = p.turn, b = n.b, a = Math.abs(m.piece);
  n.ep = -1;
  if (m.flag === 'oo' || m.flag === 'ooo') {
    const d = castleSquares(c, m.flag); b[m.from] = 0; b[m.to] = 0; b[d.king] = K * c; b[d.rook] = R * c;
  } else {
    b[m.from] = 0; b[m.to] = m.promo ? m.promo * c : m.piece;
    if (m.flag === 'ep') b[m.to - 8 * c] = 0;
    if (m.flag === 'double') n.ep = m.from + 8 * c;
  }
  const o = c === 1 ? 0 : 2;
  if (a === K) { n.rooks[o] = -1; n.rooks[o + 1] = -1; }
  for (let i = 0; i < 4; i++) if (n.rooks[i] === m.from || n.rooks[i] === m.to) n.rooks[i] = -1;
  n.half = a === P || m.capt ? 0 : p.half + 1;
  if (c === -1) n.full++;
  n.turn = -c as Side;
  return n;
}

export function pseudo(p: Position): Move[] {
  const { b, turn: c } = p, out: Move[] = [];
  const add = (from: number, to: number, flag: Flag = '', promo = 0) => out.push({ from, to, piece: b[from], capt: flag === 'ep' ? -P * c : flag === 'oo' || flag === 'ooo' ? 0 : b[to], promo, flag });
  const pawn = (from: number, to: number, flag: Flag = '') => { const r = rank(to); if (r === 0 || r === 7) for (const x of [Q, N, R, B]) add(from, to, flag, x); else add(from, to, flag); };
  for (let s = 0; s < 64; s++) {
    const v = b[s] * c; if (v <= 0) continue;
    if (v === P) {
      const u = s + 8 * c; if (!b[u]) { pawn(s, u); if (rank(s) === (c === 1 ? 1 : 6) && !b[u + 8 * c]) add(s, u + 8 * c, 'double'); }
      for (const d of [-1, 1]) { const f = file(s) + d; if (f < 0 || f > 7) continue; const t = u + d; if (b[t] * c < 0) pawn(s, t); else if (t === p.ep && !b[t]) add(s, t, 'ep'); }
    } else if (v === N || v === K) { for (const t of (v === N ? N_TO : K_TO)[s]) if (b[t] * c <= 0) add(s, t); }
    else for (const L of v === B ? [B_RAY] : v === R ? [R_RAY] : [B_RAY, R_RAY]) for (const l of L[s]) for (const t of l) { if (!b[t]) add(s, t); else { if (b[t] * c < 0) add(s, t); break; } }
  }
  /* roques, règle générale valable aussi pour Chess960 */
  const k = kingOf(p, c), o = c === 1 ? 0 : 2;
  for (const i of [0, 1]) {
    const r = p.rooks[o + i]; if (r < 0) continue;
    const flag: Flag = i ? 'ooo' : 'oo', d = castleSquares(c, flag);
    const lo = Math.min(k, r, d.king, d.rook), hi = Math.max(k, r, d.king, d.rook); let ok = true;
    for (let s = lo; s <= hi && ok; s++) if (s !== k && s !== r && b[s]) ok = false;
    for (let s = Math.min(k, d.king); s <= Math.max(k, d.king) && ok; s++) if (attacked(b, s, -c as Side)) ok = false;
    if (ok) add(k, r, flag);
  }
  return out;
}
export function legal(p: Position): Move[] {
  /* le contrôle après coup couvre les clouages, la prise en passant à découvert et la tour de roque qui protégeait le roi */
  return pseudo(p).filter(m => { const n = play(p, m); return !attacked(n.b, kingOf(n, p.turn), n.turn); });
}
export function perft(p: Position, d: number): number { const l = legal(p); if (d <= 1) return d ? l.length : 1; let n = 0; for (const m of l) n += perft(play(p, m), d - 1); return n; }

/* ——— FEN ——— */
const LET = '.PNBRQK';
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export function fromFen(fen: string): Position {
  const [bd, t = 'w', cr = '-', ep = '-', h = '0', fu = '1'] = fen.trim().split(/\s+/), b = new Int8Array(64); let r = 7, f = 0;
  for (const ch of bd) { if (ch === '/') { r--; f = 0; } else if (ch >= '1' && ch <= '8') f += +ch; else { const i = LET.indexOf(ch.toUpperCase()); if (i < 1 || r < 0 || f > 7) throw new Error('FEN'); b[r * 8 + f++] = ch === ch.toUpperCase() ? i : -i; } }
  const p: Position = { b, turn: t === 'b' ? -1 : 1, rooks: [-1, -1, -1, -1], ep: ep === '-' ? -1 : square(ep), half: +h || 0, full: +fu || 1 };
  if (b.filter(x => x === K).length !== 1 || b.filter(x => x === -K).length !== 1) throw new Error('FEN');
  for (const ch of cr) {
    if (ch === '-') continue; const c: Side = ch === ch.toUpperCase() ? 1 : -1, o = c === 1 ? 0 : 2, base = c === 1 ? 0 : 56, k = kingOf(p, c), u = ch.toUpperCase();
    if (rank(k) !== base / 8) continue;
    let s = -1;
    if (u === 'K') { for (let x = 7; x > file(k); x--) if (b[base + x] === R * c) { s = base + x; break; } }
    else if (u === 'Q') { for (let x = 0; x < file(k); x++) if (b[base + x] === R * c) { s = base + x; break; } }
    else { const x = u.charCodeAt(0) - 65; if (x >= 0 && x < 8 && b[base + x] === R * c) s = base + x; }
    if (s >= 0) p.rooks[o + (s > k ? 0 : 1)] = s;
  }
  return p;
}
const board = (p: Position) => { let o = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const v = p.b[r * 8 + f]; if (!v) { e++; continue; } if (e) { o += e; e = 0; } const l = LET[Math.abs(v)]; o += v > 0 ? l : l.toLowerCase(); } if (e) o += e; if (r) o += '/'; } return o; };
/** droits de roque : KQkq si les tours sont dans les coins, sinon lettres de colonne (Shredder-FEN) */
const rights = (p: Position) => { const std = p.rooks.every((s, i) => s < 0 || s === [7, 0, 63, 56][i]) && [0, 2].every(i => (p.rooks[i] < 0 && p.rooks[i + 1] < 0) || kingOf(p, i ? -1 : 1) === (i ? 60 : 4)); return p.rooks.map((s, i) => s < 0 ? '' : std ? 'KQkq'[i] : (i < 2 ? 'ABCDEFGH' : 'abcdefgh')[file(s)]).join('') || '-'; };
export const toFen = (p: Position) => `${board(p)} ${p.turn === 1 ? 'w' : 'b'} ${rights(p)} ${p.ep < 0 ? '-' : name(p.ep)} ${p.half} ${p.full}`;
/** clé de répétition : la prise en passant ne compte que si elle est vraiment jouable */
export const key = (p: Position) => `${board(p)} ${p.turn} ${p.rooks.join()} ${p.ep >= 0 && legal(p).some(m => m.flag === 'ep') ? p.ep : '-'}`;

/** position de départ Chess960 numéro n (0 à 959, numérotation de Scharnagl ; 518 = échecs classiques) */
export function start960(n: number): string {
  const s: string[] = Array(8).fill(''); let q = n;
  s[(q % 4) * 2 + 1] = 'B'; q = q >> 2; s[(q % 4) * 2] = 'B'; q = q >> 2;
  const free = () => s.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  s[free()[q % 6]] = 'Q'; q = Math.floor(q / 6);
  const kn = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][q], fr = free();
  s[fr[kn[0]]] = 'N'; s[fr[kn[1]]] = 'N';
  const l = free(); s[l[0]] = 'R'; s[l[1]] = 'K'; s[l[2]] = 'R';
  const w = s.join(''), c = 'ABCDEFGH'[l[2]] + 'ABCDEFGH'[l[0]], cr = n === 518 ? 'KQ' : c;
  return `${w.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${w} w ${cr}${cr.toLowerCase()} - 0 1`;
}

/* ——— fins de partie ——— */
/** ni l'un ni l'autre ne peut mater, même avec l'aide de l'adversaire */
export function deadMaterial(p: Position): boolean {
  let kn = 0; const bs = new Set<number>(); let bi = 0;
  for (let s = 0; s < 64; s++) { const a = Math.abs(p.b[s]); if (!a || a === K) continue; if (a === N) kn++; else if (a === B) { bi++; bs.add((file(s) + rank(s)) & 1); } else return false; }
  return kn + bi <= 1 || (kn === 0 && bs.size === 1);
}
/** ce camp peut-il encore mater, par une suite de coups légaux ? (chute de drapeau, article 6.9 FIDE) */
export function canMate(p: Position, c: Side): boolean {
  let mine = [0, 0, 0, 0, 0, 0, 0], his = [0, 0, 0, 0, 0, 0, 0]; const mc = new Set<number>(), hc = new Set<number>();
  for (let s = 0; s < 64; s++) { const v = p.b[s] * c; if (v > 0) { mine[v]++; if (v === B) mc.add((file(s) + rank(s)) & 1); } else if (v < 0) { his[-v]++; if (-v === B) hc.add((file(s) + rank(s)) & 1); } }
  if (mine[P] || mine[R] || mine[Q]) return true;
  if (!mine[N] && !mine[B]) return false;
  if (mine[N] + mine[B] > 1 && !(mine[N] === 0 && mc.size === 1)) return true;
  if (mine[N]) return his[P] + his[N] + his[B] + his[R] > 0;            /* cavalier seul : il faut un défenseur gênant autre que la dame */
  return his[P] + his[N] > 0 || [...hc].some(x => !mc.has(x));           /* fous d'une seule couleur */
}

/* ——— notation ——— */
export function san(p: Position, m: Move): string {
  const n = play(p, m), chk = inCheck(n) ? (legal(n).length ? '+' : '#') : '';
  if (m.flag === 'oo') return 'O-O' + chk; if (m.flag === 'ooo') return 'O-O-O' + chk;
  const a = Math.abs(m.piece), x = m.capt ? 'x' : '';
  if (a === P) return (x ? name(m.from)[0] + 'x' : '') + name(m.to) + (m.promo ? '=' + LET[m.promo] : '') + chk;
  const o = legal(p).filter(k => k.piece === m.piece && k.to === m.to && k.from !== m.from && !k.flag); let d = '';
  if (o.length) d = !o.some(k => file(k.from) === file(m.from)) ? name(m.from)[0] : !o.some(k => rank(k.from) === rank(m.from)) ? name(m.from)[1] : name(m.from);
  return LET[a] + d + x + name(m.to) + chk;
}
/** notation française : R D T F C */
export const french = (s: string) => s.replace(/[KQRBN]/g, c => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' } as Record<string, string>)[c]);
export function fromSan(p: Position, s: string): Move | null { const t = s.replace(/[+#?!]/g, '').replace(/0/g, 'O'); return legal(p).find(m => san(p, m).replace(/[+#]/g, '') === t) || null; }

/** forme courte pour l'enregistrement et le réseau : case, case, promotion */
export const pack = (m: Move) => name(m.from) + name(m.to) + (m.promo ? LET[m.promo].toLowerCase() : '');
export const unpack = (p: Position, s: string): Move | null => legal(p).find(m => pack(m) === s) || null;
/** pourquoi cette pièce ne peut pas bouger, ou pas aller là : pour l'expliquer au joueur. Vide si le coup est permis ou n'existe pas */
export type No = '' | 'bloque' | 'echec' | 'cloue' | 'roi';
export function refuse(p: Position, from: number, to = -1): No {
  const mine = (m: Move) => m.from === from && (to < 0 || targets(p, m, []).includes(to)); if (legal(p).some(mine)) return ''; const king = Math.abs(p.b[from]) === K;
  if (!pseudo(p).some(mine)) return to >= 0 ? '' : inCheck(p) ? 'echec' : 'bloque'; return king ? 'roi' : inCheck(p) ? 'echec' : 'cloue';
}
/** cases à toucher pour jouer ce coup : pour un roque, l'arrivée du roi et la tour */
export function targets(p: Position, m: Move, all: Move[]): number[] {
  if (m.flag !== 'oo' && m.flag !== 'ooo') return [m.to];
  const k = castleSquares(p.turn, m.flag).king;
  return Math.abs(k - m.from) > 1 && !all.some(o => o.from === m.from && o.to === k && !o.flag) ? [k, m.to] : [m.to];
}
