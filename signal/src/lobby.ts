/* SIGNAL — qui joue avec qui, avant la partie. La liste va par paires : 0 et 1 sont partenaires, 2 et 3 aussi, etc. Les places vides reviennent à des robots. */
import type { Player } from './engine/rules.ts'; import { BOTS } from './content/avatars.ts';
const bot = (ps: Player[]) => { const used = new Set(ps.map(p => p.id)), avs = new Set(ps.map(p => p.av)); return { ...(BOTS.find(b => !used.has(b.id) && !avs.has(b.av)) || BOTS.find(b => !used.has(b.id))!) }; };
/** complète avec des robots jusqu'à un nombre pair, quatre au moins */
export function fill(ps: Player[], min = 4) { while (ps.length < Math.max(4, min) || ps.length % 2) ps.push(bot(ps)); return ps; }
/** un nouveau venu prend la place du premier robot ; s'il n'y en a plus, une équipe s'ajoute */
export function sit(ps: Player[], p: Player) { const i = ps.findIndex(x => x.bot); if (i >= 0) ps[i] = p; else if (ps.length < 8) ps.push(p); else return false; fill(ps); return true; }
export function leaveSeat(ps: Player[], id: string) { const i = ps.findIndex(p => p.id === id); if (i >= 0) ps[i] = bot(ps); return ps; }
/** retire la dernière équipe faite seulement de robots */
export function shrink(ps: Player[]) { for (let i = ps.length - 2; i >= 0 && ps.length > 4; i -= 2) if (ps[i].bot && ps[i + 1].bot) { ps.splice(i, 2); return true; } return false; }
/** ordre autour de la table : les partenaires se font face */
export const seated = (ps: Player[]) => { const T = ps.length / 2; return [...Array.from({ length: T }, (_, i) => ps[i * 2]), ...Array.from({ length: T }, (_, i) => ps[i * 2 + 1])]; };
export const paired = (s: Player[]) => { const T = s.length / 2; return Array.from({ length: T }, (_, i) => [s[i], s[i + T]]).flat(); };
