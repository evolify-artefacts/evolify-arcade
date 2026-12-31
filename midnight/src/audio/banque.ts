/* MIDNIGHT — les sons enregistrés : le conteur et les bêtes. Un paquet est un seul fichier mp3 ; on y découpe chaque son au moment de le jouer. */
import { A } from './core.ts'; import CONTEUR from './conteur.json'; import BRUITS from './bruits.json';
type Index = Record<string, number[]>; const IDX: Record<string, Index> = { ...(CONTEUR as Record<string, Index>), bruits: BRUITS as Index };
const octets: Record<string, Promise<ArrayBuffer | null>> = {}, sons = new Map<string, Promise<AudioBuffer | null>>();
/** va chercher un paquet, une seule fois ; un échec se retente plus tard */
export const charge = (p: string) => octets[p] ||= fetch(`voix/${p}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => { if (!b) delete octets[p]; return b; });
export const dans = (p: string, k: string) => IDX[p]?.[k];
/** un son prêt à jouer */
export function extrait(p: string, k: string): Promise<AudioBuffer | null> {
  const id = p + '/' + k, x = dans(p, k); if (!x) return Promise.resolve(null); const deja = sons.get(id); if (deja) return deja;
  const f = charge(p).then(b => b && A.ac ? new Promise<AudioBuffer | null>(ok => { const m = b.slice(x[0], x[0] + x[1]); try { const r = A.ac!.decodeAudioData(m, ok, () => ok(null)); r?.catch?.(() => { }); } catch { ok(null); } }) : null);
  sons.set(id, f); void f.then(v => { if (!v) sons.delete(id); }); if (sons.size > 40) sons.delete(sons.keys().next().value!); return f;
}
