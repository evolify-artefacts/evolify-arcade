/* MOTS D'ESPIONS — liaison directe entre deux téléphones (WebRTC), sans serveur de jeu.
   WebRTC exige un aller-retour : une offre, puis une réponse. On n'en garde que l'indispensable pour qu'elles tiennent dans un QR code lisible. */
import type { Bus } from './bus.ts'; import { config } from './bus.ts';
export const canRtc = () => typeof RTCPeerConnection !== 'undefined';
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const te = new TextEncoder(), td = new TextDecoder();
export interface Ticket { type: 'offer' | 'answer'; id: number; ufrag: string; pwd: string; fp: Uint8Array; cand: { k: 0 | 1; a: string; p: number }[] }
const v6 = (s: string): number[] => { const [h, t] = s.split('::'), f = (x?: string) => x ? x.split(':').flatMap(y => { const n = parseInt(y, 16); return [n >> 8, n & 255]; }) : [], a = f(h), b = f(t); return t === undefined ? a : [...a, ...Array(16 - a.length - b.length).fill(0), ...b]; };
export function read(sdp: string, type: 'offer' | 'answer', id: number): Ticket {
  const g = (r: RegExp) => (sdp.match(r) || [])[1]?.trim() || '', cand: Ticket['cand'] = []; const seen = new Set<string>();
  for (const m of sdp.matchAll(/a=candidate:\S+ 1 (\S+) \d+ (\S+) (\d+) typ (\S+)/g)) { if (m[1].toLowerCase() !== 'udp' || (m[4] !== 'host' && m[4] !== 'srflx')) continue; const k = m[2] + m[3]; if (seen.has(k)) continue; seen.add(k); cand.push({ k: m[4] === 'host' ? 0 : 1, a: m[2], p: +m[3] }); }
  cand.sort((a, b) => +a.a.includes(':') - +b.a.includes(':')); return { type, id, ufrag: g(/a=ice-ufrag:(.+)/), pwd: g(/a=ice-pwd:(.+)/), fp: Uint8Array.from(g(/a=fingerprint:sha-256 (.+)/i).split(':').map(x => parseInt(x, 16))), cand: cand.slice(0, 6) };
}
export function pack(t: Ticket): string {
  const o: number[] = [t.type === 'offer' ? 1 : 2, t.id >> 8 & 255, t.id & 255], s = (x: string) => { const b = te.encode(x); o.push(b.length, ...b); }; s(t.ufrag); s(t.pwd); o.push(...t.fp, t.cand.length);
  for (const c of t.cand) { const u = c.a.match(/^([0-9a-f-]{36})\.local$/i); if (u) { const h = u[1].replace(/-/g, ''); o.push(2 << 1 | c.k); for (let i = 0; i < 32; i += 2) o.push(parseInt(h.slice(i, i + 2), 16)); } else if (c.a.includes(':')) o.push(1 << 1 | c.k, ...v6(c.a)); else if (/^\d+(\.\d+){3}$/.test(c.a)) o.push(c.k, ...c.a.split('.').map(Number)); else { o.push(3 << 1 | c.k); s(c.a); } o.push(c.p >> 8, c.p & 255); }
  return b64(new Uint8Array(o));
}
export function unpack(code: string): Ticket {
  const b = un64(code.trim().replace(/^.*(?:#direct-|CS:)/s, '')); let i = 0; const n = () => { if (i >= b.length) throw new Error('code'); return b[i++]; }, take = (k: number) => { if (i + k > b.length) throw new Error('code'); i += k; return b.slice(i - k, i); }, s = () => td.decode(take(n()));
  const ty = n(); if (ty !== 1 && ty !== 2) throw new Error('code'); const id = n() << 8 | n(), ufrag = s(), pwd = s(), fp = take(32), cand: Ticket['cand'] = []; if (/[^\x21-\x7e]/.test(ufrag + pwd)) throw new Error('code');
  for (let c = n(); c > 0; c--) { const f = n(), k = (f & 1) as 0 | 1, h = f >> 1; let a: string; if (h === 0) a = take(4).join('.'); else if (h === 1) { const x = take(16); a = Array.from({ length: 8 }, (_, j) => (x[j * 2] << 8 | x[j * 2 + 1]).toString(16)).join(':'); } else if (h === 2) a = Array.from(take(16), y => y.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') + '.local'; else { a = s(); if (!/^[\w.-]+$/.test(a)) throw new Error('code'); } cand.push({ k, a, p: n() << 8 | n() }); }
  return { type: ty === 1 ? 'offer' : 'answer', id, ufrag, pwd, fp, cand };
}
export const toSdp = (t: Ticket) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...t.cand.map((c, i) => `a=candidate:${i + 1} 1 udp ${(c.k ? 1686052607 : 2122260223) - i * 256} ${c.a} ${c.p} typ ${c.k ? 'srflx raddr 0.0.0.0 rport 0' : 'host'}`), 'a=ice-ufrag:' + t.ufrag, 'a=ice-pwd:' + t.pwd, 'a=fingerprint:sha-256 ' + Array.from(t.fp, x => x.toString(16).padStart(2, '0').toUpperCase()).join(':'), `a=setup:${t.type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');

/** une liaison directe ; onUp(1) quand le canal est ouvert, onUp(0) quand il tombe */
export class Peer implements Bus {
  pc: RTCPeerConnection; dc: RTCDataChannel | null = null; id = 0; private closed = false; private isUp = false;
  constructor(private on: (o: any) => void, private st: (n: number) => void) {
    this.pc = new RTCPeerConnection({ iceServers: (config().stun || []).map(urls => ({ urls })) }); const chk = () => { const s = this.pc.connectionState; if (s === 'failed' || s === 'closed') this.state(false); }; this.pc.onconnectionstatechange = chk; this.pc.ondatachannel = e => this.wire(e.channel);
  }
  private state(v: boolean) { if (v === this.isUp && v) return; const w = this.isUp; this.isUp = v; if (!this.closed && (v || w || this.pc.connectionState === 'failed')) this.st(+v); }
  private wire(d: RTCDataChannel) { this.dc = d; d.onopen = () => this.state(true); d.onclose = () => this.state(false); d.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 60000) return; try { this.on(JSON.parse(e.data)); } catch { /* illisible */ } }; if (d.readyState === 'open') this.state(true); }
  private gathered(ms = 2500) { return new Promise<void>(r => { if (this.pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, ms); this.pc.addEventListener('icegatheringstatechange', () => { if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
  async offer() { this.id = Math.floor(Math.random() * 65535) + 1; this.wire(this.pc.createDataChannel('jeu', { ordered: true })); await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gathered(); return pack(read(this.pc.localDescription!.sdp, 'offer', this.id)); }
  async answer(code: string) { const t = unpack(code); if (t.type !== 'offer') throw new Error('sens'); this.id = t.id; await this.pc.setRemoteDescription({ type: 'offer', sdp: toSdp(t) }); await this.pc.setLocalDescription(await this.pc.createAnswer()); await this.gathered(); return pack(read(this.pc.localDescription!.sdp, 'answer', t.id)); }
  async accept(code: string) { const t = unpack(code); if (t.type !== 'answer') throw new Error('sens'); if (t.id !== this.id) throw new Error('perime'); if (this.pc.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: toSdp(t) }); }
  send(o: object) { if (this.dc?.readyState === 'open') try { this.dc.send(JSON.stringify(o)); } catch { /* canal en fermeture */ } }
  up() { return +(this.dc?.readyState === 'open'); } wake() { }
  close() { this.closed = true; try { this.dc?.close(); this.pc.close(); } catch { /* */ } }
}
