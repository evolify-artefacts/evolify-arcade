/* APLOMB — jeu à distance.
   L'hôte fait autorité et diffuse l'état complet (absolu, répété) ; l'invité propose ses coups.
   Un message perdu se répare donc tout seul au suivant.
   Transports : salle de l'artefact dans Claude · relais MQTT publics et/ou Supabase Realtime sur le web.
   Sur le web, tout est chiffré en AES-GCM avec une clé tirée du code du salon. */
(function (G) {
  'use strict';
  const CFG = () => window.APLOMB_CONFIG || {}, te = new TextEncoder(), td = new TextDecoder(), ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
  const inClaude = () => !!(window.claude && window.claude.use);
  const cleanCode = w => String(w || '').toLowerCase().replace(/^.*salon-/, '').replace(/[^a-z0-9]/g, '').slice(0, 6);
  const newCode = () => { const a = crypto.getRandomValues(new Uint32Array(6)); return Array.from(a, x => ABC[x % ABC.length]).join(''); };
  const rid = () => Math.random().toString(36).slice(2, 10);

  /* client MQTT 3.1.1 minimal, QoS 0 */
  function mqtt(url, topic, onMsg, onState) {
    let ws, ping, dead = false, wait = 400, up = false, timer, last = 0, asked = 0, began = 0;
    const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const pkt = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; L.push(d); } while (n); const o = new Uint8Array(1 + L.length + body.length); o[0] = h; o.set(L, 1); o.set(body, 1 + L.length); return o; };
    const raw = p => { if (ws && ws.readyState === 1) ws.send(p); }, state = v => { if (up !== v) { up = v; onState(); } };
    /* un relais renvoie nos propres messages : s'il se tait alors qu'on vient de lui parler, la liaison est morte même si le navigateur
       la croit ouverte (retour de veille, changement de réseau). On en ouvre une autre sans attendre qu'il s'en aperçoive. */
    const mute = () => up && asked > 0 && Date.now() - asked > 3000;
    function renew() { const w = ws; ws = null; clearInterval(ping); state(false); try { w && w.close(); } catch (e) { } wait = 400; open(); }
    function open() {
      clearTimeout(timer); if (dead) return; asked = 0; began = Date.now(); let buf = new Uint8Array(0), me; try { me = ws = new WebSocket(url, 'mqtt'); } catch (e) { return retry(); }
      ws.binaryType = 'arraybuffer'; const guard = setTimeout(() => { if (!up && me === ws) try { me.close(); } catch (e) { } }, 7000);
      ws.onopen = () => { if (me !== ws) return; last = Date.now(); raw(pkt(0x10, new Uint8Array([...str('MQTT'), 4, 2, 0, 40, ...str('ap' + rid() + rid().slice(0, 4))]))); };
      ws.onmessage = e => {
        if (me !== ws) return; last = Date.now(); asked = 0; const a = new Uint8Array(e.data), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
        for (;;) {
          let i = 1, m = 1, len = 0, d; if (buf.length < 2) return; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * m; m *= 128; } while (d & 128);
          if (buf.length < i + len) return; const t = buf[0] >> 4, p = buf.slice(i, i + len); buf = buf.slice(i + len);
          if (t === 2) { if (p[1]) { me.close(); return; } raw(pkt(0x82, new Uint8Array([0, 1, ...str(topic), 0]))); }
          else if (t === 9) { clearTimeout(guard); wait = 400; state(true); clearInterval(ping); let k = 0; ping = setInterval(() => { if (mute()) renew(); else if (++k % 12 === 0) { asked = asked || Date.now(); raw(new Uint8Array([0xC0, 0])); } }, 1000); }
          else if (t === 3) onMsg(p.slice(2 + ((p[0] << 8) | p[1])));
        }
      };
      ws.onclose = ws.onerror = () => { clearTimeout(guard); if (me !== ws) return; clearInterval(ping); state(false); ws = null; retry(); };
    }
    function retry() { if (dead) return; clearTimeout(timer); timer = setTimeout(open, wait + Math.random() * 300); wait = Math.min(6000, wait * 1.7); }
    open(); return { send(b) { if (!up) return; const h = str(topic), x = new Uint8Array(h.length + b.length); x.set(h); x.set(b, h.length); asked = asked || Date.now(); raw(pkt(0x30, x)); }, up: () => up, wake(k = 0) { if (k === 2 || (up ? k === 1 && (mute() || Date.now() - last > 2500) : !ws || Date.now() - began > 4000)) renew(); }, close() { dead = true; clearTimeout(timer); clearInterval(ping); try { ws && ws.close(); } catch (e) { } } };
  }
  /* Supabase Realtime, canal « broadcast », protocole Phoenix 1.0.0 */
  const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function supabase(cfg, room, onMsg, onState) {
    let ws, beat, timer, dead = false, up = false, wait = 400, ref = 1, last = 0, asked = 0, began = 0; const topic = 'realtime:aplomb-' + room, url = cfg.url.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0';
    const tx = (event, payload, t) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t || topic, event, payload, ref: String(ref++), join_ref: '1' })); }, state = v => { if (up !== v) { up = v; onState(); } };
    function renew() { const w = ws; ws = null; clearInterval(beat); state(false); try { w && w.close(); } catch (e) { } wait = 400; open(); }
    function open() {
      clearTimeout(timer); if (dead) return; asked = 0; began = Date.now(); let me; try { me = ws = new WebSocket(url); } catch (e) { return retry(); }
      ws.onopen = () => { if (me !== ws) return; tx('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }); clearInterval(beat); let k = 0; beat = setInterval(() => { if (asked && Date.now() - asked > 4000) renew(); else if (++k % 5 === 0) { asked = asked || Date.now(); tx('heartbeat', {}, 'phoenix'); } }, 1000); };
      ws.onmessage = e => { if (me !== ws) return; last = Date.now(); asked = 0; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && m.payload && m.payload.status === 'ok') { wait = 400; state(true); } else if (m.event === 'phx_error' || m.event === 'phx_close') me.close(); else if (m.event === 'broadcast' && m.payload && m.payload.payload && typeof m.payload.payload.b === 'string') { try { onMsg(unb64(m.payload.payload.b)); } catch (x) { } } };
      ws.onclose = ws.onerror = () => { if (me !== ws) return; clearInterval(beat); state(false); ws = null; retry(); };
    }
    function retry() { if (dead) return; clearTimeout(timer); timer = setTimeout(open, wait + Math.random() * 300); wait = Math.min(8000, wait * 1.7); }
    open(); return { send(b) { if (up) tx('broadcast', { type: 'broadcast', event: 'm', payload: { b: b64(b) } }); }, up: () => up, wake(k = 0) { if (k === 2 || (up ? k === 1 && Date.now() - last > 6500 : !ws || Date.now() - began > 4000)) renew(); }, close() { dead = true; clearTimeout(timer); clearInterval(beat); try { ws && ws.close(); } catch (e) { } } };
  }
  async function webBus(code, onObj, onState) {
    if (!(window.crypto && crypto.subtle)) throw { code: 'insecure' };
    const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('aplomb.v1'), iterations: 60000 }, base, 384));
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), room = Array.from(bits.slice(32), b => b.toString(16).padStart(2, '0')).join('');
    const got = async b => { try { onObj(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))))); } catch (e) { } };
    const W = [], st = () => onState(W.filter(w => w.up()).length), c = CFG(); if (c.supabase && c.supabase.url && c.supabase.key) W.push(supabase(c.supabase, room, got, st)); for (const u of c.relays || []) W.push(mqtt(u, 'aplomb/v1/' + room, got, st)); if (!W.length) throw { code: 'norelay' };
    return { async send(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), b = new Uint8Array(12 + x.length); b.set(iv); b.set(x, 12); W.forEach(w => w.send(b)); }, up: () => W.filter(w => w.up()).length, wake: k => W.forEach(w => w.wake(k)), close: () => W.forEach(w => w.close()) };
  }
  /* dans Claude : salle nommée de l'artefact, état porté par la « presence » (renvoyée aux nouveaux venus par la plateforme) */
  async function claudeBus(code, onObj, onState) {
    const room = await Promise.race([window.claude.use('room').catch(() => null), new Promise(r => setTimeout(() => r(null), 12000))]); if (!room) throw { code: 'noroom' };
    let r, ok = false, off = () => { }, dead = false, busy = false, last = null;
    const enter = async () => { r = await room.join('aplomb-' + code); if (dead) { r.leave().catch(() => { }); return; } ok = !!r.connected(); const u1 = r.onPeers(c => c.joined.concat(c.updated).forEach(p => { if (!p.sameTab && p.presence && p.presence.m) onObj(p.presence.m); }), () => { ok = false; onState(0); }), u2 = r.onConnection(v => { ok = v; onState(v ? 1 : 0); }); off = () => { u1(); u2(); }; };
    try { await enter(); } catch (e) { throw { code: 'noroom' }; }
    const send = o => { last = o; if (!busy) r.presence({ m: JSON.parse(JSON.stringify(o)) }).catch(() => { }); };
    /* 2 : sortir de la salle et y rentrer ; en dessous, la plateforme rétablit la salle toute seule */
    return { send, up: () => ok ? 1 : 0, wake(k = 0) { if (k < 2 || busy || dead) return; busy = true; off(); const old = r; (async () => { try { await old.leave(); } catch (e) { } try { await enter(); } catch (e) { ok = false; } busy = false; if (dead) return; onState(ok ? 1 : 0); if (ok && last) send(last); })(); }, close() { dead = true; off(); r.leave().catch(() => { }); } };
  }
  const bus = (code, a, b) => (inClaude() ? claudeBus : webBus)(code, a, b);
  /* chaque émetteur numérote ; seul le plus récent compte (plusieurs relais livrent des doublons) */
  const fresh = (map, m) => { const a = map[m.f]; if (a && (m.e < a[0] || (m.e === a[0] && m.n <= a[1]))) return false; map[m.f] = [m.e, m.n]; return true; };
  const okProf = p => p && typeof p === 'object' ? { id: String(p.id || '').slice(0, 24), name: String(p.name || 'Joueur').slice(0, 16), av: G.avatars.id(p.av), skin: G.skins.get(p.skin).id } : null;

  /* h : onGuest(prof), onAct(act), onReady(key), onEmote(id), onNet(n), onPeer(alive), onClash(), onTaken()
     wake(k) : 0, rouvrir ce qui est fermé ; 1, refaire aussi les liaisons muettes ; 2, tout refaire */
  async function host(code, h) {
    const f = 'h' + rid(), e = Date.now(), seen = {}; let n = 0, S = null, timer, closed = false, gid = h.gid || null, seenAt = 0, lastEm = null, alive = false, b, gE = 0, heard = 0;
    const push = () => { timer = null; if (b && S && !closed) b.send({ ...S, r: 'h', f, e, n: ++n, gid }); }, soon = () => { if (!timer) timer = setTimeout(push, 25); };
    b = await bus(code, m => {
      if (!m || closed || typeof m !== 'object') return; if (m.r === 'h') { if (m.f !== f && !m.bye && m.e > e && S && S.host && m.host && m.host.id === S.host.id) { /* ce salon a été rouvert sur le même appareil : le plus récent le tient */ stop(); h.onTaken && h.onTaken(); return; } if (m.f !== f && !m.bye && m.e < e) h.onClash && h.onClash(); return; }
      if (m.r !== 'g' || typeof m.id !== 'string' || m.id.length > 24 || !fresh(seen, m)) return;
      if (!gid && !m.bye) gid = m.id; if (m.id !== gid) { if (m.q) soon(); return; }
      if (m.e < gE && alive) return; /* ancien onglet du même invité */ gE = m.e; heard = Date.now(); if (m.bye) { seenAt = 0; if (alive) { alive = false; h.onPeer(false); } return; } seenAt = Date.now(); if (!alive) { alive = true; h.onPeer(true); }
      const p = okProf(m.prof); if (p) h.onGuest(p); if (m.act && typeof m.act.mv === 'string') h.onAct(m.act); if (m.ready) h.onReady(String(m.ready)); if (m.rs && h.onRestart) h.onRestart(String(m.rs)); if (m.em && m.em[0] !== lastEm) { lastEm = m.em[0]; if (Date.now() - m.em[0] < 15000) h.onEmote(m.em[1] | 0); } if (m.q) soon();
    }, u => { h.onNet(u); if (u) soon(); });
    const beat = setInterval(() => { push(); if (alive && Date.now() - seenAt > 5500) { alive = false; h.onPeer(false); } }, 2000), stop = () => { if (closed) return; closed = true; clearInterval(beat); clearTimeout(timer); setTimeout(() => b && b.close(), 400); };
    return { set(o) { S = o; soon(); }, kick() { gid = null; alive = false; soon(); }, gid: () => gid, wake(k) { b.wake(k); push(); }, heard: () => heard, up: () => b.up(), close() { if (closed) return; b.send({ r: 'h', f, e, n: ++n, bye: 1 }); stop(); } };
  }
  /* h : onState(S), onNet(n), onHost(alive), onBye() */
  async function guest(code, prof, h) {
    const f = 'g' + rid(), e = Date.now(), seen = {}; let n = 0, b, X = { prof }, last = 0, heard = 0, woke = 0, hE = 0, alive = false, closed = false;
    const push = q => { if (b && !closed) b.send({ r: 'g', f, e, n: ++n, id: prof.id, ...X, q: q ? 1 : 0 }); };
    b = await bus(code, m => { if (!m || closed || m.r !== 'h' || (m.e < hE && alive) || !fresh(seen, m)) return; hE = m.e; if (m.bye) { last = 0; alive = false; h.onHost(false); h.onBye && h.onBye(); return; } last = heard = Date.now(); if (!alive) { alive = true; h.onHost(true); } h.onState(m); }, u => { h.onNet(u); if (u) push(true); });
    push(true); const beat = setInterval(() => { const t = Date.now(); push(!last || t - last > 3000); /* l'hôte se tait : on refait les liaisons muettes sans attendre */ if (heard && t - heard > 3500 && t - woke > 6000) { woke = t; b.wake(1); } if (alive && t - last > 5500) { alive = false; h.onHost(false); } }, 2000), fast = setInterval(() => { if (X.act) push(true); }, 800);
    return { set(o) { X = { ...X, ...o }; for (const k in X) if (X[k] == null) delete X[k]; push(); }, wake(k) { b.wake(k); push(true); }, heard: () => heard, up: () => b.up(), close() { if (closed) return; b.send({ r: 'g', f, e, n: ++n, id: prof.id, bye: 1 }); closed = true; clearInterval(beat); clearInterval(fast); setTimeout(() => b.close(), 400); } };
  }
  const link = code => { const c = CFG(); if (inClaude()) return (c.artifact || '') + '#salon-' + code; return location.origin + location.pathname + '#salon-' + code; };
  function qr(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c} ${r}h1v1h-1z`; return { n, p }; }
  G.net = { host, guest, newCode, cleanCode, link, qr, inClaude, okProf };
})(globalThis.APLOMB = globalThis.APLOMB || {});
