/* SHÉRIF — la lumière réfléchie : un studio de panneaux doux, calculé une fois par rendu. Les métaux et le verre lui doivent tout. */
import * as T from 'three';
export function studio(R: T.WebGLRenderer, sky = '#fff3e0', side = '#cfe4ff', floor = '#6b4a45', k = 1): T.Texture {
  const S = new T.Scene(), box = new T.BoxGeometry(1, 1, 1), add = (c: string, i: number, p: [number, number, number], s: [number, number, number]) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(...p); m.scale.set(...s); m.lookAt(0, 0, 0); S.add(m); };
  const room = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(floor).multiplyScalar(.75 * k), side: T.BackSide })); room.scale.setScalar(30); S.add(room);
  add(sky, 5.5 * k, [-4, 9, 4], [7, 5, .2]); add(sky, 2.6 * k, [5, 10, -3], [4, 7, .2]); add(side, 2.2 * k, [-11, 3, -3], [3, 8, .2]); add(side, 1.7 * k, [11, 4, 5], [2.4, 7, .2]); add(sky, 1.3 * k, [0, 4, 12], [9, 1.6, .2]); add(side, .9 * k, [0, 6, -12], [12, 3, .2]);
  const P = new T.PMREMGenerator(R), t = P.fromScene(S, .03).texture; P.dispose(); S.traverse(o => { if (o instanceof T.Mesh) (o.material as T.Material).dispose(); }); box.dispose(); return t;
}
