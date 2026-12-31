/* FLEET — la liste d'équipage, sans dessin : numéros valides et reprise des anciens portraits */
export const NB_CREW = 18, NB_SKINS = 6;
const ok = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n;
/** personnage et teint valides ; un ancien portrait garde toujours le même personnage */
export function heroOf(f: any): { a: number; s: number } { const o = (k: string) => ok(f?.[k], 99) ? f[k] as number : 0; return { a: ok(f?.a, NB_CREW) ? f.a : (o('e') * 5 + o('m') * 3 + o('t')) % NB_CREW, s: ok(f?.s, NB_SKINS) ? f.s : o('m') % NB_SKINS }; }
