/* SIGNAL — qui joue avec qui, avant la partie. La liste va par paires : 0 et 1 sont partenaires, 2 et 3 aussi, etc. Les places vides reviennent à des robots. */
import type { Player } from './engine/rules.ts'; import { AVATARS, BOTS } from './content/avatars.ts';
const bot = (ps: Player[]) => { const used = new Set(ps.map(p => p.id)), avs = new Set(ps.flatMap(p => [p.av, p.name.toLowerCase()])); return { ...(BOTS.find(b => !used.has(b.id) && !avs.has(b.av) && !avs.has(b.name.toLowerCase())) || BOTS.find(b => !used.has(b.id))!) }; };
/** complète avec des robots jusqu'à un nombre pair, quatre au moins */
export function fill(ps: Player[], min = 4) { while (ps.length < Math.max(4, min) || ps.length % 2) ps.push(bot(ps)); return ps; }
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** deux personnes n'ont jamais le même visage ni le même nom : la dernière arrivée change, sans toucher à son profil. Un arrivant déjà assis garde ce qu'il avait reçu. */
export function distinct(ps: Player[], p: Player): Player {
  const L = ps.filter(x => !x.bot && x.id !== p.id), old = ps.find(x => x.id === p.id), face = (a: string) => !L.some(x => x.av === a), free = (n: string) => !L.some(x => same(x.name, n)), nom = (a: string) => AVATARS.find(x => x.id === a)?.n || 'Joueur';
  const av = face(p.av) ? p.av : old && face(old.av) ? old.av : (AVATARS.find(a => face(a.id) && free(a.n) && !ps.some(x => x.av === a.id)) || AVATARS.find(a => face(a.id)))!.id;
  /* un nom laissé par défaut suit le visage ; un nom choisi reçoit un numéro */
  let name = p.name === 'Joueur' || (av !== p.av && p.name === nom(p.av)) ? nom(av) : p.name; if (!free(name)) { const b = name.slice(0, 12).trim(); if (old && old.name.startsWith(b + ' ') && free(old.name)) name = old.name; else for (let i = 2; !free(name); i++) name = b + ' ' + i; }
  return { ...p, name, av };
}
/** un robot ne garde ni le visage ni le nom d'une personne assise */
export function clear(ps: Player[]) { ps.forEach((b, i) => { if (b.bot && ps.some(x => !x.bot && (x.av === b.av || same(x.name, b.name)))) ps[i] = bot(ps); }); return ps; }
/** un nouveau venu prend la place du premier robot ; s'il n'y en a plus, une équipe s'ajoute */
export function sit(ps: Player[], p: Player) { const i = ps.findIndex(x => x.bot); if (i >= 0) ps[i] = p; else if (ps.length < 8) ps.push(p); else return false; clear(fill(ps)); return true; }
export function leaveSeat(ps: Player[], id: string) { const i = ps.findIndex(p => p.id === id); if (i >= 0) ps[i] = bot(ps); return ps; }
/** retire la dernière équipe faite seulement de robots */
export function shrink(ps: Player[]) { for (let i = ps.length - 2; i >= 0 && ps.length > 4; i -= 2) if (ps[i].bot && ps[i + 1].bot) { ps.splice(i, 2); return true; } return false; }
/** ordre autour de la table : les partenaires se font face */
export const seated = (ps: Player[]) => { const T = ps.length / 2; return [...Array.from({ length: T }, (_, i) => ps[i * 2]), ...Array.from({ length: T }, (_, i) => ps[i * 2 + 1])]; };
export const paired = (s: Player[]) => { const T = s.length / 2; return Array.from({ length: T }, (_, i) => [s[i], s[i + T]]).flat(); };
