/* LOWKEY — deux joueurs d'une même partie ne se confondent jamais.
   Un téléphone neuf s'appelle toujours « Joueur 1 » avec le premier personnage : l'hôte donne au suivant un nom et un personnage libres. */
interface Who { id: string; name: string; av: string }
const low = (s: string) => s.trim().toLocaleLowerCase('fr');
export function distinct<P extends Who>(p: P, all: Who[], avs: string[]): P {
  const o = all.filter(x => x.id !== p.id), names = new Set(o.map(x => low(x.name))), used = new Set(o.map(x => x.av)); let { name, av } = p;
  if (names.has(low(name))) { const base = name.replace(/\s*\d+$/, '') || 'Joueur'; for (let i = 2; names.has(low(name)); i++) name = `${base.slice(0, 13 - String(i).length).trim()} ${i}`; }
  if (used.has(av)) av = avs.find(a => !used.has(a)) || av;
  return { ...p, name, av };
}
