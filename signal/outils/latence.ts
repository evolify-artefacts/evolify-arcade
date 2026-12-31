/* mesure l'arbitrage : un hôte et trois invités aussi rapides les uns que les autres veulent la même carte, 20 000 fois par réseau. « npm run latence » */
import { Arbiter } from '../src/engine/arbiter.ts';
const N = 20000, g = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / .707; }, NET: [string, number[], number][] = [['Même Wi-Fi, direct', [0, 8, 12, 18], 3], ['Relais, bonne 4G', [0, 60, 90, 120], 15], ['Un invité lointain', [0, 30, 60, 280], 25], ['Réseau agité', [0, 120, 180, 240], 60]];
const pc = (a: number[]) => a.map(x => (x / N * 100).toFixed(0).padStart(3) + ' %').join('  '); console.log('Part des cartes gagnées (parfait : 25 % chacun)\n                       hôte   A      B      C');
for (const [nom, rtt, jit] of NET) {
  const naif = [0, 0, 0, 0], juste = [0, 0, 0, 0]; let vrai = 0;
  for (let k = 0; k < N; k++) { const A = new Arbiter({ rtt: p => rtt[p], jit: p => p ? jit : 0, far: () => [1, 2, 3] }); A.show([1], 0); const c = rtt.map((r, p) => { const rt = Math.max(150, 420 + g() * 90), dn = r ? Math.max(1, r / 2 + Math.abs(g()) * jit) : 0, up = r ? Math.max(1, r / 2 + Math.abs(g()) * jit) : 0; return { p, rt, at: dn + rt, arr: dn + rt + up }; }).sort((a, b) => a.arr - b.arr); naif[c[0].p]++; let won = -1; for (const x of c) { while (won < 0 && A.due <= x.arr) { const v = A.settle(A.due); if (v.length) won = v[0].claim.p; } if (won < 0) A.claim({ p: x.p, k: 1, give: 9, take: 1, rt: x.rt, at: x.at }, x.arr); } if (won < 0) won = A.settle(A.due)[0].claim.p; juste[won]++; if (won === [...c].sort((a, b) => a.rt - b.rt)[0].p) vrai++; }
  console.log(nom.padEnd(21), pc(naif), ' premier arrivé'); console.log(' '.repeat(21), pc(juste), ` arbitre de Signal ; le plus rapide gagne ${(vrai / N * 100).toFixed(0)} fois sur 100`);
}
