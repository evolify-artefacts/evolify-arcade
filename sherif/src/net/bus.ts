/* SHÉRIF — les chemins par lesquels plusieurs appareils se parlent. Module venu de Checkmate et de Lowkey, sans rapport avec les règles du jeu.
   1. dans Claude : la « salle » de l'artefact ; 2. sur le web : relais publics gratuits, messages chiffrés ; 3. direct : WebRTC (voir rtc.ts). */
/** wake : 0, rouvrir ce qui est fermé ; 1, refaire aussi les liaisons muettes ; 2, tout refaire */
export interface Bus { send(o: object): void; up(): number; wake(k?: 0 | 1 | 2): void; close(): void }
export interface NetConfig { relays?: string[]; stun?: string[]; artifact?: string }
export const config = (): NetConfig => (window as unknown as { SHERIF_CONFIG?: NetConfig }).SHERIF_CONFIG || {};
type On = (o: any) => void; type Up = (n: number) => void;
interface Claude { use(n: string): Promise<any> }
const claude = () => (window as unknown as { claude?: Claude }).claude;
export const inClaude = () => !!claude()?.use;
const te = new TextEncoder(), td = new TextDecoder(), ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), x => ABC[x % ABC.length]).join('');
export const cleanCode = (w: string) => String(w || '').toLowerCase().replace(/^.*partie-/, '').replace(/[^a-z0-9]/g, '').slice(0, 6);
const rid = () => Math.random().toString(36).slice(2, 10);

/* client MQTT 3.1.1 minimal, sans accusé : les messages sont absolus et répétés, une perte se répare seule */
function mqtt(url: string, topic: string, onMsg: (b: Uint8Array) => void, onState: () => void): Omit<Bus, 'send'> & { send(b: Uint8Array): void } {
  let ws: WebSocket | null = null, ping = 0, dead = false, wait = 400, up = false, timer = 0, last = 0, asked = 0;
  const str = (s: string) => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h: number, body: Uint8Array) => { const L: number[] = []; let n = body.length; do { let d = n % 128; n >>= 7; if (n) d |= 128; L.push(d); } while (n); const o = new Uint8Array(1 + L.length + body.length); o[0] = h; o.set(L, 1); o.set(body, 1 + L.length); return o; };
  const raw = (p: Uint8Array) => { if (ws?.readyState === 1) ws.send(p as Uint8Array<ArrayBuffer>); }, state = (v: boolean) => { if (up !== v) { up = v; onState(); } };
  /* un relais renvoie nos propres messages : s'il se tait alors qu'on vient de lui parler, la liaison est morte même si le navigateur la croit ouverte
     (retour de veille, changement de réseau). On n'attend pas qu'il s'en aperçoive, ce qui peut prendre 40 secondes : on en ouvre une autre. */
  const mute = () => up && asked > 0 && Date.now() - asked > 3000;
  function renew() { const w = ws; ws = null; clearInterval(ping); state(false); try { w?.close(); } catch { /* déjà fermé */ } wait = 400; open(); }
  function open() {
    clearTimeout(timer); if (dead) return; asked = 0; let buf = new Uint8Array(0), me: WebSocket; try { me = ws = new WebSocket(url, 'mqtt'); } catch { return retry(); } me.binaryType = 'arraybuffer';
    const guard = setTimeout(() => { if (!up && me === ws) try { me.close(); } catch { /* déjà fermé */ } }, 7000);
    me.onopen = () => { if (me !== ws) return; last = Date.now(); raw(pkt(0x10, new Uint8Array([...str('MQTT'), 4, 2, 0, 40, ...str('st' + rid() + rid().slice(0, 4))]))); };
    me.onmessage = e => {
      if (me !== ws) return; last = Date.now(); asked = 0; const a = new Uint8Array(e.data as ArrayBuffer), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
      for (;;) { let i = 1, m = 1, len = 0, d = 0; if (buf.length < 2) return; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * m; m *= 128; } while (d & 128); if (buf.length < i + len) return; const t = buf[0] >> 4, p = buf.slice(i, i + len); buf = buf.slice(i + len);
        if (t === 2) { if (p[1]) { me.close(); return; } raw(pkt(0x82, new Uint8Array([0, 1, ...str(topic), 0]))); }
        else if (t === 9) { clearTimeout(guard); wait = 400; state(true); clearInterval(ping); let k = 0; ping = window.setInterval(() => { if (mute()) renew(); else if (++k % 12 === 0) { asked ||= Date.now(); raw(new Uint8Array([0xC0, 0])); } }, 1000); }
        else if (t === 3) onMsg(p.slice(2 + ((p[0] << 8) | p[1]))); }
    };
    me.onclose = me.onerror = () => { clearTimeout(guard); if (me !== ws) return; clearInterval(ping); state(false); ws = null; retry(); };
  }
  function retry() { if (dead) return; clearTimeout(timer); timer = window.setTimeout(open, wait + Math.random() * 300); wait = Math.min(6000, wait * 1.7); }
  open(); return { send(b) { if (!up) return; const h = str(topic), x = new Uint8Array(h.length + b.length); x.set(h); x.set(b, h.length); asked ||= Date.now(); raw(pkt(0x30, x)); }, up: () => +up, wake(k = 0) { if (!up || k === 2 || (k === 1 && (mute() || Date.now() - last > 2500))) renew(); }, close() { dead = true; clearTimeout(timer); clearInterval(ping); try { ws?.close(); } catch { /* */ } } };
}
async function webBus(code: string, on: On, st: Up): Promise<Bus> {
  if (!crypto?.subtle) throw new Error('insecure'); const R = config().relays || []; if (!R.length) throw new Error('norelay');
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('sherif.v1'), iterations: 60000 }, base, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic = 'sherif/v1/' + Array.from(bits.slice(32), b => b.toString(16).padStart(2, '0')).join('');
  const got = async (b: Uint8Array) => { try { on(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))))); } catch { /* message étranger */ } };
  const W: ReturnType<typeof mqtt>[] = []; const up = () => W.filter(w => w.up()).length; for (const u of R) W.push(mqtt(u, topic, b => void got(b), () => st(up())));
  return { async send(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), b = new Uint8Array(12 + x.length); b.set(iv); b.set(x, 12); W.forEach(w => w.send(b)); }, up, wake: k => W.forEach(w => w.wake(k)), close: () => W.forEach(w => w.close()) };
}
async function claudeBus(code: string, on: On, st: Up): Promise<Bus> {
  const limit = <X,>(p: Promise<X>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('noroom')), ms))]);
  const room = await limit(claude()!.use('room'), 12000).catch(() => null); if (!room) throw new Error('noroom'); let r: any = null, ok = false, off = () => { }, dead = false, last: object | null = null, busy = false, tour = 0, heard = Date.now();
  /* entrer dans la salle ; une entrée qui aboutit trop tard, après une autre, est refermée aussitôt */
  const enter = () => { const k = ++tour; return limit(room.join('sherif-' + code).then((x: any) => {
    if (dead || k !== tour) { x.leave().catch(() => { }); return; } r = x; ok = !!x.connected();
    const u1 = x.onPeers((c: any) => c.joined.concat(c.updated).forEach((p: any) => { if (!p.sameTab && p.presence?.m) { heard = Date.now(); on(p.presence.m); } }), () => { ok = false; st(0); }), u2 = x.onConnection((v: boolean) => { ok = v; st(+v); }); off = () => { u1(); u2(); };
  }), 12000); };
  try { await enter(); } catch { dead = true; throw new Error('noroom'); }
  const send = (o: object) => { last = o; if (busy || !r) return; r.presence({ m: JSON.parse(JSON.stringify(o)) }).catch((e: unknown) => console.warn('salle', e)); };
  return { send, up: () => +ok, wake(k = 0) {
    /* la salle se dit ouverte mais plus personne n'y parle : on en sort et on y revient */ if (!k || (k === 1 && Date.now() - heard < 3500) || busy || dead) return; heard = Date.now(); busy = true; off(); off = () => { }; const old = r; r = null;
    void (async () => { try { if (old) await limit(old.leave(), 2000); } catch { /* déjà sortie */ } try { await enter(); } catch (e) { ok = false; console.warn('salle', e); } busy = false; if (dead) return; st(+ok); if (last) send(last); })();
  }, close() { dead = true; off(); r?.leave().catch(() => { }); } };
}
/* banc d'essai, seulement avec ?essai=trajet,gigue,perte dans l'adresse : relie des onglets du même navigateur en imitant un réseau lent */
async function testBus(code: string, on: On, st: Up): Promise<Bus> {
  const [lat, jit, loss] = (new URLSearchParams(location.search).get('essai') || '').split(',').map(Number), ch = new BroadcastChannel('sherif-' + code); let last = 0; ch.onmessage = e => on(e.data); setTimeout(() => st(1), 50);
  return { send(o) { if (Math.random() < (loss || 0)) return; const m = JSON.parse(JSON.stringify(o)), t = Math.max(last + .1, performance.now() + (lat || 0) + Math.random() * (jit || 0)); last = t; setTimeout(() => { try { ch.postMessage(m); } catch { /* fermé */ } }, t - performance.now()); }, up: () => 1, wake() { }, close: () => ch.close() };
}
export const testing = () => typeof location !== 'undefined' && location.search.includes('essai=');
export const openBus = (code: string, on: On, st: Up): Promise<Bus> => (testing() ? testBus : inClaude() ? claudeBus : webBus)(code, on, st);
