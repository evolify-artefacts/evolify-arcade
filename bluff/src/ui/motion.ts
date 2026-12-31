/* secouer le vrai téléphone, là où le navigateur le permet (jamais dans la vue Claude) */
import { inClaude } from '../net/bus.ts';
export const canMove = () => typeof DeviceMotionEvent !== 'undefined' && !inClaude() && isSecureContext && matchMedia('(pointer: coarse)').matches;
export function onShake(f: (x: number, y: number) => void) { const h = (e: DeviceMotionEvent) => { const a = e.acceleration || e.accelerationIncludingGravity; if (a) f(a.x || 0, a.y || 0); }; addEventListener('devicemotion', h); return () => removeEventListener('devicemotion', h); }
