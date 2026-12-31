/* LABYRINTH — apprendre en cinq gestes, sur le vrai plateau */
import { useEffect, useState } from 'react'; import { dist } from '../engine/maze.ts'; import { store } from '../store.ts'; import type { Lesson, Table } from '../table.ts';
const C: Lesson['r'] = { n: 7, w: 4, k: 0, b: 0, r: false, t: 0, inc: 0, j: 0, z: false, f: 'moi', av: 0 };
export const LESSONS: (Lesson & { t: string; p: string; ok: string })[] = [
  { t: 'Avance', p: 'Ton but : les fanions à ta couleur, tout en haut. Touche la case devant toi.', ok: 'Une case par tour.', r: C, m: '', tools: ['m'], want: (_a, b, n) => dist(n, 0) < dist(b, 0) ? '' : 'Plutôt vers le haut' },
  { t: 'Saute', p: 'Un coureur te barre la route. Passe par-dessus.', ok: 'Un saut vaut un seul tour.', r: C, m: 'm38 m10 m31 m17 m24 h0', tools: ['m'], want: a => a === 'm10' ? '' : 'Vise la case derrière lui' },
  { t: 'Pose une barrière', p: 'Fais-la glisser devant ton adversaire pour l’obliger à un détour.', ok: 'Il perd des pas, tu en gagnes.', r: C, m: 'm38 m10', tools: ['w'], tool: 'w', want: (a, b, n) => 'hv'.includes(a[0]) && dist(n, 1) > dist(b, 1) ? '' : 'Elle ne le gêne pas encore' },
  { t: 'Laisse un chemin', p: 'Il ne lui reste qu’une sortie, vers le bas. Essaie de la fermer.', ok: 'Impossible : chacun garde toujours un chemin.', r: C, m: 'v2 h24 v3 h28', tools: ['w'], tool: 'w', deny: true, want: () => 'Juste sous lui, à plat' },
  { t: 'En plus : la clé', p: 'Dans le mode Clés, une barrière peut pivoter. Touche celle qui te gêne.', ok: 'Tu connais le jeu.', r: { ...C, k: 1 }, m: 'v0 h33 v4 h31', tools: ['k'], tool: 'k', want: (a, b, n) => a[0] === 'k' && dist(n, 0) < dist(b, 0) ? '' : 'Celle-ci n’ouvre rien' },
];
/** fait avancer la table de leçon en leçon */
export function useLesson(t: Table, end: () => void) { const on = t.mode === 'lecon', [i, setI] = useState(0); useEffect(() => { if (on) t.teach(LESSONS[i]); }, [t, i]); return { on, i, l: LESSONS[i], next: () => { if (i + 1 < LESSONS.length) setI(i + 1); else { store.up({ learnt: true }); end(); } }, prev: i ? () => setI(i - 1) : null }; }
