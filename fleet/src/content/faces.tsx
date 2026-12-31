/* FLEET — les portraits : la photo d'un membre de l'équipage sur le fond du joueur. */
import { useLayoutEffect, useState } from 'react'; import type { Prof } from '../store.ts'; import { backdrop, portrait, ready } from './avatars.ts';
export function Ava({ p, s = 44 }: { p: Pick<Prof, 'c' | 'f'>; s?: number }) {
  const [u, set] = useState(() => ready(p.c, p.f) || ''), [a, b] = backdrop(p.c); useLayoutEffect(() => portrait(p.c, p.f, set), [p.c.m, p.c.g, p.c.x, p.f?.a, p.f?.s]);
  return <span className="ava" aria-hidden="true" style={{ width: s, height: s, background: `linear-gradient(118deg,${a} 58%,${b} 58.500%)` }}>{u && <img src={u} width={s} height={s} alt="" draggable={false} />}</span>;
}
