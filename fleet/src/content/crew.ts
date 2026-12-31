/* FLEET — la liste d'équipage, sans dessin : numéros valides et reprise des anciens portraits */
export const NB_CREW = 18, NB_SKINS = 6;
const ok = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n;
/** personnage et teint valides ; un ancien portrait garde toujours le même personnage */
export function heroOf(f: any): { a: number; s: number } { const o = (k: string) => ok(f?.[k], 99) ? f[k] as number : 0; return { a: ok(f?.a, NB_CREW) ? f.a : (o('e') * 5 + o('m') * 3 + o('t')) % NB_CREW, s: ok(f?.s, NB_SKINS) ? f.s : o('m') % NB_SKINS }; }
interface Who { id: string; name: string; c: { m: string; g: string; x?: string }; f: { a: number; s: number } }
/** deux téléphones neufs ont le même prénom et le même portrait : l'invité est renommé et change de personnage, de la même façon sur les deux écrans */
export function apart<P extends Who>(host: P, guest: P): P {
  if (host.id === '?' || guest.id === '?') return guest; const w = (s: string) => s.trim().toLowerCase(); let { name, f } = guest;
  if (w(name) === w(host.name)) name = /^joueur( \d+)?$/i.test(name.trim()) ? w(name) === 'joueur 2' ? 'Joueur 1' : 'Joueur 2' : name.trim().slice(0, 12) + ' 2';
  if (f.a === host.f.a && f.s === host.f.s && guest.c.m === host.c.m && guest.c.g === host.c.g && (guest.c.x || '') === (host.c.x || '')) f = { ...f, a: (f.a + 7) % NB_CREW };
  return name === guest.name && f === guest.f ? guest : { ...guest, name, f };
}
