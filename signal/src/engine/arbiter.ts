/* SIGNAL — l'arbitre des gestes simultanés. Il tourne chez l'hôte, ne connaît ni l'écran ni le réseau.

   Le problème : « premier message reçu, premier servi » avantage l'hôte, dont les gestes n'ont aucun trajet à faire.
   La règle d'ici, pour une carte commune : gagne celui qui a réagi le plus vite, entre l'instant où la carte est apparue
   SUR SON ÉCRAN et l'instant où son doigt s'est posé. Chaque téléphone mesure ce temps chez lui ; le trajet ne compte plus.
   L'hôte attend donc, avant de trancher, le temps qu'il faut au plus lent pour que son geste arrive s'il avait été plus rapide.

   Pour une annonce, il n'y a pas d'apparition à mesurer (le signe est dans la pièce) : on compare les instants, ramenés à l'horloge de l'hôte. */
export interface Claim { p: number; k: number; give: number; take: number; /** réaction mesurée sur le téléphone, ms */ rt: number; /** instant du geste, horloge de l'hôte */ at: number }
export interface Shout { p: number; kind: 'kems' | 'double' | 'contre'; team: number; at: number }
export interface Links { /** aller-retour mesuré avec ce joueur, ms ; 0 pour l'hôte et les robots */ rtt(p: number): number; /** irrégularité de cette liaison, ms */ jit?(p: number): number; /** joueurs reliés */ far(): number[] }
export interface Verdict { claim: Claim; ok: boolean; /** ceux qui voulaient la même carte */ vs: number[]; by: number; /** écart avec le suivant ou avec le gagnant, ms */ d: number }
/** écart sous lequel deux réactions sont dites égales : une image à 60 Hz */
export const TIE = 16;
/** on n'attend jamais plus longtemps, même pour une très mauvaise liaison */
export const MAX_WAIT = 350;
/** ce qu'on accorde à l'imprécision du réseau avant de ne plus croire un temps annoncé */
export const TRUST = 120;
type Held = Claim & { rt: number; end: number };
export class Arbiter {
  private shown = new Map<number, number>(); private q: Held[] = []; private shouts: (Shout & { end: number })[] = []; private won: number[] = [];
  constructor(private net: Links, private rnd: () => number = Math.random) { }
  /** les cartes communes viennent d'être envoyées à cet instant */
  show(cards: number[], now: number) { const m = new Map<number, number>(); for (const c of cards) m.set(c, this.shown.get(c) ?? now); this.shown = m; }
  reset() { this.q = []; this.shouts = []; this.shown.clear(); }
  private slow(but: number) { return Math.min(MAX_WAIT, Math.max(0, ...this.net.far().filter(p => p !== but).map(p => this.net.rtt(p) + 2 * (this.net.jit?.(p) || 0)))); }
  busy(p: number) { return this.q.some(c => c.p === p); }
  get idle() { return !this.q.length && !this.shouts.length; }
  /** renvoie faux si la carte n'est déjà plus là : trop tard, sans discussion */
  claim(c: Claim, now: number): boolean {
    const t = this.shown.get(c.take); if (t === undefined || this.busy(c.p)) return false;
    const r = this.net.rtt(c.p), seen = now - t - r, rt = Math.max(0, r ? Math.max(c.rt, seen - TRUST) : c.rt), wait = this.slow(c.p);
    this.q.push({ ...c, rt, at: Math.max(c.at, now - r / 2 - TRUST), end: wait ? Math.min(now + wait + 12, Math.max(now, t + rt + wait + 12)) : now }); return true;
  }
  shout(s: Shout, now: number) { if (this.shouts.some(x => x.p === s.p)) return; const r = this.net.rtt(s.p), at = Math.min(now, Math.max(s.at, now - r / 2 - TRUST)), w = this.slow(s.p) / 2; this.shouts.push({ ...s, at, end: w ? Math.max(now, at + w + 12) : now }); }
  /** prochain instant où il y aura quelque chose à trancher */
  get due() { return Math.min(...this.q.map(c => c.end), ...this.shouts.map(s => s.end), Infinity); }
  /** les échanges mûrs. Une carte se tranche d'un coup, avec tous ceux qui la voulaient */
  settle(now: number): Verdict[] { const out: Verdict[] = []; for (const card of new Set(this.q.filter(c => c.end <= now).map(c => c.take))) out.push(...this.judge(card, this.q.filter(c => c.take === card))); return out; }
  private judge(card: number, all: Held[]): Verdict[] {
    this.q = this.q.filter(c => c.take !== card); if (!all.length) return []; all.sort((a, b) => a.rt - b.rt); const w = (p: number) => this.won[p] || 0;
    /* égalité à une image près : la carte va à celui qui a gagné le moins de duels, puis au hasard */
    const tie = all.filter(c => c.rt - all[0].rt < TIE).map(c => ({ c, r: this.rnd() })).sort((a, b) => w(a.c.p) - w(b.c.p) || a.r - b.r), best = tie[0].c, lose = all.filter(c => c !== best); if (lose.length) this.won[best.p] = w(best.p) + 1;
    this.shown.delete(card); const gap = (c: Claim) => Math.round(Math.abs(c.rt - best.rt));
    return [{ claim: best, ok: true, vs: lose.map(c => c.p), by: best.p, d: lose.length ? gap(lose[0]) : 0 }, ...lose.map(c => ({ claim: c, ok: false, vs: [best.p], by: best.p, d: gap(c) }))];
  }
  /** une annonce est mûre : les échanges faits avant elle passent d'abord, les autres sont refusés, puis la première annonce l'emporte */
  verdict(now: number): { first: Shout; late: Shout[]; before: Verdict[] } | null {
    if (!this.shouts.length || !this.shouts.some(s => s.end <= now)) return null;
    const s = [...this.shouts].sort((a, b) => a.at - b.at), first = s[0], ok = this.q.filter(c => c.at <= first.at), no = this.q.filter(c => c.at > first.at), before: Verdict[] = []; this.q = ok;
    for (const card of new Set(ok.map(c => c.take))) before.push(...this.judge(card, ok.filter(c => c.take === card))); for (const c of no) before.push({ claim: c, ok: false, vs: [], by: -1, d: 0 });
    this.q = []; this.shouts = []; return { first, late: s.slice(1), before };
  }
}
