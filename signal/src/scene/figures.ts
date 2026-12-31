/* SIGNAL — les couleurs (♠ ♥ ♦ ♣) et les trois figures, dessinées pour le jeu. Valet : un mousse ; Dame : une navigatrice ; Roi : un amiral */
import { type C2, disc, poly, rr } from './paint.ts';
/** 0 pique, 1 cœur, 2 carreau, 3 trèfle, dans un carré de côté s centré */
export function pipPath(c: C2, s: number, x: number, y: number, z: number) {
  c.save(); c.translate(x, y); c.scale(z / 100, z / 100); c.beginPath();
  if (s === 1) { c.moveTo(0, 46); c.bezierCurveTo(-18, 24, -50, 6, -50, -20); c.bezierCurveTo(-50, -52, -10, -54, 0, -24); c.bezierCurveTo(10, -54, 50, -52, 50, -20); c.bezierCurveTo(50, 6, 18, 24, 0, 46); }
  else if (s === 0) { c.moveTo(0, -50); c.bezierCurveTo(16, -26, 48, -10, 48, 14); c.bezierCurveTo(48, 38, 18, 42, 7, 24); c.quadraticCurveTo(8, 42, 20, 50); c.lineTo(-20, 50); c.quadraticCurveTo(-8, 42, -7, 24); c.bezierCurveTo(-18, 42, -48, 38, -48, 14); c.bezierCurveTo(-48, -10, -16, -26, 0, -50); }
  else if (s === 2) { c.moveTo(0, -52); c.quadraticCurveTo(16, -18, 40, 0); c.quadraticCurveTo(16, 18, 0, 52); c.quadraticCurveTo(-16, 18, -40, 0); c.quadraticCurveTo(-16, -18, 0, -52); }
  else { c.arc(0, -25, 23, Math.PI * .75, Math.PI * .25); c.arc(25, 9, 23, -Math.PI * .75, Math.PI * .85); c.lineTo(6, 20); c.quadraticCurveTo(8, 40, 20, 50); c.lineTo(-20, 50); c.quadraticCurveTo(-8, 40, -6, 20); c.arc(-25, 9, 23, Math.PI * .15, -Math.PI * .25); }
  c.closePath(); c.restore();
}
export const pip = (c: C2, s: number, x: number, y: number, z: number, col: string) => { pipPath(c, s, x, y, z); c.fillStyle = col; c.fill(); };
export interface Pal { skin: string; hair: string; coat: string; trim: string; hat: string; ink: string; mark: string }
/** buste dans une boîte 200 × 200 centrée en (0, 0) : la tête en haut, les épaules coupées en bas */
export function bust(c: C2, k: number, p: Pal, s: number) {
  c.save(); c.lineJoin = c.lineCap = 'round';
  const eyes = (y: number, look = 0) => { for (const x of [-15, 15]) { disc(c, x + look, y, 4.200, p.ink); } };
  if (k === 0) { /* le mousse : béret à pompon, foulard, marinière */
    poly(c, [-84, 104, -72, 58, -30, 42, 30, 42, 72, 58, 84, 104], p.coat); c.save(); c.beginPath(); c.moveTo(-84, 104); c.lineTo(-72, 58); c.lineTo(-30, 42); c.lineTo(30, 42); c.lineTo(72, 58); c.lineTo(84, 104); c.clip(); c.fillStyle = p.trim; for (let y = 62; y < 104; y += 16) c.fillRect(-90, y, 180, 7); c.restore();
    c.fillStyle = p.skin; c.fillRect(-14, 20, 28, 30); poly(c, [-32, 40, 32, 40, 0, 76], p.hat); poly(c, [-6, 66, 6, 66, 12, 92, -12, 92], p.hat);
    c.beginPath(); c.moveTo(-36, -30); c.lineTo(36, -30); c.lineTo(36, 2); c.quadraticCurveTo(34, 34, 0, 36); c.quadraticCurveTo(-34, 34, -36, 2); c.fillStyle = p.skin; c.fill();
    c.beginPath(); c.moveTo(-40, -36); c.lineTo(40, -36); c.lineTo(40, -6); c.quadraticCurveTo(22, -8, 14, -22); c.quadraticCurveTo(-8, -6, -40, -4); c.fillStyle = p.hair; c.fill();
    c.beginPath(); c.moveTo(-52, -38); c.bezierCurveTo(-60, -84, 50, -92, 58, -44); c.quadraticCurveTo(58, -34, 44, -32); c.lineTo(-44, -28); c.quadraticCurveTo(-52, -30, -52, -38); c.fillStyle = p.hat; c.fill(); rr(c, -45, -40, 90, 12, 5); c.fillStyle = p.trim; c.fill(); disc(c, 6, -84, 11, p.trim);
    eyes(4, 2); c.strokeStyle = p.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, 22); c.quadraticCurveTo(6, 26, 14, 18); c.stroke();
  } else if (k === 1) { /* la navigatrice : longue tresse, couronne de rose des vents, col montant */
    c.beginPath(); c.moveTo(-50, -20); c.bezierCurveTo(-66, -84, 66, -84, 50, -20); c.bezierCurveTo(54, 20, 72, 40, 60, 100); c.lineTo(24, 100); c.lineTo(24, 20); c.lineTo(-24, 20); c.lineTo(-24, 60); c.lineTo(-56, 60); c.bezierCurveTo(-62, 30, -50, 10, -50, -20); c.fillStyle = p.hair; c.fill();
    poly(c, [-80, 104, -66, 62, -24, 46, 24, 46, 66, 62, 80, 104], p.coat); poly(c, [-34, 46, 0, 84, 34, 46, 24, 38, -24, 38], p.trim); c.fillStyle = p.skin; c.fillRect(-12, 22, 24, 28); poly(c, [-12, 48, 12, 48, 0, 62], p.skin);
    c.beginPath(); c.moveTo(-32, -26); c.lineTo(32, -26); c.quadraticCurveTo(36, 30, 0, 38); c.quadraticCurveTo(-36, 30, -32, -26); c.fillStyle = p.skin; c.fill();
    c.beginPath(); c.moveTo(-38, 6); c.quadraticCurveTo(-34, -30, 4, -34); c.quadraticCurveTo(34, -32, 38, 6); c.quadraticCurveTo(48, -50, 0, -54); c.quadraticCurveTo(-48, -50, -38, 6); c.fillStyle = p.hair; c.fill();
    poly(c, [-40, -48, -46, -82, -22, -66, 0, -100, 22, -66, 46, -82, 40, -48], p.hat); disc(c, 0, -62, 7, p.trim); disc(c, -46, -84, 5, p.hat); disc(c, 46, -84, 5, p.hat);
    eyes(2); c.strokeStyle = p.ink; c.lineWidth = 3.500; for (const x of [-15, 15]) { c.beginPath(); c.moveTo(x - 8, -5); c.quadraticCurveTo(x, -11, x + 8, -6); c.stroke(); } c.fillStyle = p.mark; c.beginPath(); c.moveTo(-9, 20); c.quadraticCurveTo(0, 15, 9, 20); c.quadraticCurveTo(0, 30, -9, 20); c.fill(); disc(c, 34, 20, 5, p.trim); disc(c, -34, 20, 5, p.trim);
  } else { /* l'amiral : barbe carrée, bicorne, épaulettes */
    poly(c, [-88, 104, -80, 60, -30, 44, 30, 44, 80, 60, 88, 104], p.coat); for (const x of [-1, 1]) { rr(c, x < 0 ? -90 : 52, 54, 38, 13, 5); c.fillStyle = p.trim; c.fill(); for (let i = 0; i < 4; i++) c.fillRect((x < 0 ? -87 : 55) + i * 9, 64, 5, 14); }
    c.fillStyle = p.skin; c.fillRect(-34, -30, 68, 44); c.beginPath(); c.moveTo(-40, -8); c.lineTo(-40, 34); c.quadraticCurveTo(-34, 78, 0, 80); c.quadraticCurveTo(34, 78, 40, 34); c.lineTo(40, -8); c.quadraticCurveTo(30, 8, 0, 8); c.quadraticCurveTo(-30, 8, -40, -8); c.fillStyle = p.hair; c.fill();
    c.beginPath(); c.moveTo(-80, -30); c.quadraticCurveTo(-44, -44, -34, -76); c.quadraticCurveTo(0, -104, 34, -76); c.quadraticCurveTo(44, -44, 80, -30); c.quadraticCurveTo(0, -20, -80, -30); c.fillStyle = p.hat; c.fill(); c.strokeStyle = p.trim; c.lineWidth = 6; c.beginPath(); c.moveTo(-76, -31); c.quadraticCurveTo(0, -20, 76, -31); c.stroke(); pip(c, s, 0, -56, 30, p.trim);
    eyes(-6); c.strokeStyle = p.ink; c.lineWidth = 5; for (const x of [-1, 1]) { c.beginPath(); c.moveTo(x * 7, -15); c.lineTo(x * 24, -18); c.stroke(); } c.beginPath(); c.moveTo(-20, 18); c.quadraticCurveTo(-10, 8, 0, 14); c.quadraticCurveTo(10, 8, 20, 18); c.strokeStyle = p.skin; c.lineWidth = 6; c.stroke(); c.fillStyle = p.mark; rr(c, -8, 24, 16, 6, 3); c.fill();
  } c.restore();
}
