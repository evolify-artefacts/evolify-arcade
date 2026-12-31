/* SHÉRIF — ce qui part quand on retourne une balle : cartouche de laiton ou d'argent, boulet, bouchon, dynamite ou tarte. La pointe regarde vers +z. */
import * as T from 'three'; import { ball, box, col, cone, cyl, hide, ring, Sculpt, tube } from './sculpt.ts';
/** couleurs des éclats, et timbre de l'impact */
export const ECLAT: Record<string, string[]> = { laiton: ['#ffd23e', '#ff8a2a', '#fff3cf'], argent: ['#ffffff', '#c9d4de', '#8fb4d8'], boulet: ['#2b2a30', '#ff7a2a', '#8a8790'], bouchon: ['#d9a566', '#f0cf9a', '#a8743c'], dynamite: ['#ff4a2a', '#ffb52e', '#fff3cf'], tarte: ['#fffaf0', '#fff0d6', '#e23b2e'] };
const slug = (S: Sculpt, a: string, b: string, c: string) => { const p = [[.001, -1], [.5, -1], [.54, -.96], [.54, -.86], [.44, -.82], [.44, -.76], [.5, -.7], [.5, .3], [.46, .36]].map(q => new T.Vector2(q[0], q[1])), t = [[.46, .36], [.46, .5], [.42, .78], [.32, 1.02], [.18, 1.18], [.001, 1.24]].map(q => new T.Vector2(q[0], q[1])); S.add(new T.LatheGeometry(p, 36), a, [0, 0, 0], 1, [Math.PI / 2, 0, 0]).add(new T.LatheGeometry(t, 36), b, [0, 0, 0], 1, [Math.PI / 2, 0, 0]).add(ring(.05, 30), c, [0, 0, .3], [.49, .49, .6]).add(cyl(20), c, [0, 0, -1.01], [.2, .03, .2], [Math.PI / 2, 0, 0]); };
const shine = new T.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .26 });
export class Balle {
  g = new T.Group(); body = new T.Group(); private t = 0; kind = ''; private geo: T.BufferGeometry[] = [];
  constructor(kind = 'laiton') { this.g.add(this.body); this.dress(kind); }
  dress(k: string) {
    if (k === this.kind) return; this.kind = k; this.geo.forEach(g => g.dispose()); this.geo = []; this.body.clear(); const S = new Sculpt(); let metal = true;
    switch (k) {
      case 'argent': slug(S, '#dfe7ee', '#f7fbff', '#7d8b99'); S.add(ring(.05, 30), '#7d8b99', [0, 0, -.2], [.5, .5, .6]); break;
      case 'boulet': S.add(ball(36), '#34333b', [0, 0, 0], .82).add(cyl(14), '#5a5660', [0, 0, -.8], [.2, .2, .2], [Math.PI / 2, 0, 0]).add(tube([[0, 0, -.9], [.05, .15, -1.15], [-.02, .35, -1.3]], .05, .04, 8), '#d9b98a').add(ball(10), '#ffb52e', [-.02, .38, -1.32], .11); break;
      case 'bouchon': metal = false; S.add(new T.CylinderGeometry(.5, .4, 1.3, 30), (x, y, z) => col(Math.sin(x * 31 + y * 17) * Math.sin(z * 29 - y * 23) > .55 ? '#a8743c' : '#dcae74'), [0, 0, .1], 1, [Math.PI / 2, 0, 0]).add(tube([[0, 0, -.6], [.2, .12, -1], [-.15, -.05, -1.4], [.1, .1, -1.8]], .04), '#fbeed3'); break;
      case 'dynamite': metal = false; for (const [x, y] of [[0, .27], [.25, -.16], [-.25, -.16]]) S.add(cyl(22), '#d2382a', [x, y, 0], [.25, 1.7, .25], [Math.PI / 2, 0, 0]).add(cyl(18), '#f3dfb8', [x, y, .86], [.2, .04, .2], [Math.PI / 2, 0, 0]); for (const z of [-.4, .4]) S.add(ring(.09, 30), '#2e1a12', [0, 0, z], [.52, .52, .8]); S.add(tube([[0, .1, -.85], [.1, .3, -1.15], [-.05, .5, -1.3]], .04), '#d9b98a').add(ball(10), '#ffb52e', [-.05, .54, -1.33], .14); break;
      case 'tarte': metal = false; S.add(new T.CylinderGeometry(1, .72, .34, 34), '#d9964a', [0, 0, -.1], 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 18; i++) S.add(ball(8), '#e8ab5e', [Math.cos(i * .349) * .97, Math.sin(i * .349) * .97, .07], [.17, .17, .11]); S.add(ball(26), '#fffaf0', [0, 0, .1], [.9, .9, .3]); for (let i = 0; i < 6; i++) S.add(ball(12), '#ffffff', [Math.cos(i * 1.047) * .5, Math.sin(i * 1.047) * .5, .34], [.27, .27, .22]); S.add(ball(14), '#d2382a', [0, 0, .52], .2); break;
      default: slug(S, '#efb23a', '#c8743c', '#8f5a16');
    }
    void box; void cone; const m = S.mesh(metal ? shine : hide()); this.geo.push(m.geometry); this.body.add(m);
  }
  /** elle tourne sur elle-même en vol */
  tick(dt: number, still = false) { this.t += dt; if (!still) this.body.rotation.z = this.t * 9; }
  /** la même forme, pour la poser debout sur un jeton */
  copy(): T.Mesh { const o = this.body.children[0] as T.Mesh, m = new T.Mesh(o.geometry, o.material); m.castShadow = true; return m; }
  dispose() { this.geo.forEach(g => g.dispose()); }
}
