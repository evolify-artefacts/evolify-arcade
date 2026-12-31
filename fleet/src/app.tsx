/* FLEET — point d'entrée : relie les écrans, la scène et la liaison entre téléphones */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'; import { createRoot } from 'react-dom/client';
import type { Side } from './engine/rules.ts'; import { Stage } from './scene/stage.ts'; import { world } from './scene/worlds.ts'; import { haptic, sound } from './audio/sound.ts'; import { store, type Data, type Prof } from './store.ts'; import { Table, type Kept as Wire } from './table.ts'; import { Link } from './net/link.ts'; import { Peer } from './net/rtc.ts'; import { cleanCode, inClaude, newCode } from './net/bus.ts';
import { Ava, Bande, Icon, Logo, nm, tap, useStore } from './ui/kit.tsx'; import { GameScreen } from './ui/game.tsx'; import { tolerant } from './ui/doigt.ts'; import { History, RulesPage, Settings } from './ui/more.tsx'; import { Lobby, Online, type Net } from './ui/online.tsx'; import { LEVELS, Setup } from './ui/setup.tsx'; import { StylePage } from './ui/style.tsx';

type Screen = 'home' | 'setup' | 'bot' | 'online' | 'game' | 'style' | 'rules' | 'history' | 'settings';
const NKEY = 'fleet.partie'; interface Kept { role: 'host' | 'guest'; kind: Net['kind']; code: string; w?: Wire }
const kept = (): Kept | null => { try { return JSON.parse(localStorage.getItem(NKEY) || 'null'); } catch { return null; } }, keepNet = (k: Kept | null) => { try { if (k) localStorage.setItem(NKEY, JSON.stringify(k)); else localStorage.removeItem(NKEY); } catch { /* stockage refusé */ } };
const friend: Prof = { id: '?', name: 'Ton ami', c: { m: 'taches', g: 'mousse' }, f: { a: 10, s: 0 } }, coin = (d: Data): Side => d.first === 'moi' ? 0 : d.first === 'autre' ? 1 : Math.random() < .5 ? 0 : 1;
const why = (e: unknown) => ({ noroom: 'La liaison entre téléphones n’est pas disponible dans cette vue. Ouvre le jeu dans l’app Claude ou sur son site.', insecure: 'Le jeu doit être ouvert en https pour relier deux téléphones.', norelay: 'Aucun relais n’est réglé : utilise la liaison sans serveur.', sens: 'Ce n’est pas le bon code : il faut scanner la réponse affichée chez ton ami.', perime: 'Cette réponse ne correspond pas à ton invitation. Recommencez du début.' } as Record<string, string>)[(e as Error)?.message] || 'Ce code n’est pas lisible. Réessaie.';

function Home({ stage, go, resume, far }: { stage: Stage; go: (s: Screen) => void; resume: () => void; far: () => void }) {
  const d = useStore(), hero = useRef<HTMLDivElement>(null), k = kept(), r = d.resume, me = store.prof(d.me), drag = useRef(0);
  useEffect(() => { const f = () => { const q = hero.current!.getBoundingClientRect(); stage.setInsets(Math.round(q.top), Math.round(innerWidth - q.right), Math.round(innerHeight - q.bottom), Math.round(q.left)); }, o = new ResizeObserver(f); o.observe(hero.current!); o.observe(document.body); f(); return () => o.disconnect(); }, []);
  useEffect(() => { stage.show('accueil', me.c); }, [me.c.m, me.c.g]);
  const T = (i: string, n: string, s: Screen) => <button onClick={tap(() => go(s))}><Icon n={i} s={26} /><span>{n}</span></button>;
  return <main className="home"><h1><Logo /></h1><div className="hero" ref={hero} onPointerDown={e => { sound.unlock(); stage.poke(e.clientX, e.clientY); }} onPointerMove={e => { if (e.buttons && e.timeStamp - drag.current > 160) { drag.current = e.timeStamp; stage.poke(e.clientX, e.clientY); } }} />
    <div className="deck"><Bande c={me.c} />
      {k ? <button className="resume" onClick={tap(far)}><Icon n="wifi" /><span><b>Rejoindre ta partie</b><small>{k.w ? `Contre ${nm(k.w.p[k.role === 'host' ? 1 : 0])}` : `Code ${k.code}`}</small></span><Icon n="next" /></button> : r && <button className="resume" onClick={tap(resume)}><span className="duo"><Ava p={r.p[0]} s={42} /><Ava p={r.p[1]} s={42} /></span><span><b>Reprendre</b><small>{nm(r.p[0])} contre {nm(r.p[1])}</small></span><Icon n="next" /></button>}
      <div className="jouer"><button onClick={tap(() => go('setup'))}><Icon n="un" s={30} /><span>Un téléphone</span></button><button onClick={tap(() => go('online'))}><Icon n="deux" s={30} /><span>Deux téléphones</span></button></div>
      <nav className="petits">{T('solo', 'Solo', 'bot')}{T('style', 'Style', 'style')}{T('regles', 'Règles', 'rules')}{T('parties', 'Parties', 'history')}{T('reglages', 'Réglages', 'settings')}</nav></div></main>;
}

function App({ stage }: { stage: Stage }) {
  const d = useStore(), [scr, setScr] = useState<Screen>('home'), [t, setT] = useState<Table | null>(null), [net, setNet] = useState<Net | null>(null), [err, setErr] = useState(''), [lobby, setLobby] = useState(false), peer = useRef<Peer | null>(null), tr = useRef<Table | null>(null); tr.current = t; { const c = (window as any).fl; if (c) c.t = t; }
  useLayoutEffect(() => { stage.level = d.level; stage.ambient = d.ambient; sound.set(d.sound, d.vol, d.amb); haptic.on = d.haptic; stage.touch(3); }, [d.level, d.ambient, d.sound, d.vol, d.amb, d.haptic]);
  useLayoutEffect(() => { stage.setLook(d.look); const w = world(d.look.world), r = document.documentElement.style; for (const [k, v] of Object.entries(w.ui)) r.setProperty('--' + k, v); r.setProperty('--ea', w.mark[2]); r.setProperty('--to', w.mark[0]); r.setProperty('--co', w.id === 'cahier' ? '#ffc12e' : w.mark[1]); document.querySelector('meta[name=theme-color]')?.setAttribute('content', w.sky); sound.world(w.snd); }, [d.look]);
  const calm = !['home', 'game', 'style'].includes(scr) || lobby; useEffect(() => { const f = () => { stage.hold = calm && innerWidth < 900 && innerWidth < innerHeight; stage.touch(3); }; f(); sound.air(scr === 'home' || scr === 'game' || scr === 'style'); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [calm, scr]);
  const me = store.prof(d.me); useEffect(() => { if (scr !== 'style') return; stage.show('style', me.c); }, [scr === 'style', me.c.m, me.c.g, d.look.world]);
  useEffect(() => { if (scr === 'home' || scr === 'game') return; const f = () => { const e = document.querySelector('.page')?.getBoundingClientRect(); if (e) void (innerWidth >= 900 || innerWidth > innerHeight ? stage.setInsets(20, Math.round(innerWidth - e.left), 20, 20) : scr === 'style' && stage.setInsets(10, 0, Math.round(innerHeight - e.top), 0)); }; f(); addEventListener('resize', f); return () => { removeEventListener('resize', f); stage.partying = false; }; }, [scr]);
  const swap = (n: Table | null) => { tr.current?.destroy(); tr.current = n; setT(n); }, clear = () => { peer.current?.close(); peer.current = null; setNet(null); setLobby(false); setErr(''); };
  const home = () => { const k = tr.current; if (k) k.auto = false; if (k?.far && k.end) keepNet(null); swap(null); clear(); setScr('home'); }, enter = (n: Table) => { swap(n); setScr('game'); };
  /* ——— un téléphone, ou seul ——— */
  const local = () => { clear(); swap(null); enter(new Table(stage, { mode: 'passe', p: [store.prof(d.me), store.prof(d.vs)], r: d.rules, first: coin(d) })); }, solo = () => { clear(); swap(null); enter(new Table(stage, { mode: 'solo', p: [store.prof(d.me), LEVELS[d.lv - 1].p], r: d.rules, first: coin(d), lv: d.lv })); };
  const resume = () => { const r = d.resume; if (!r) return; try { enter(new Table(stage, { mode: r.mode, p: r.p, r: r.s.r, lv: r.lv, resume: r })); } catch { store.up({ resume: null }); } }, past = (h: Data['hist'][number]) => { swap(null); clear(); enter(new Table(stage, { mode: 'revoir', p: h.p, r: h.s.r, past: h })); }, replay = () => { const h = store.d.hist.find(x => x.id === tr.current?.id); if (h) { if (tr.current?.far) keepNet(null); past(h); } };
  /* ——— deux téléphones ——— */
  const link = (role: 'host' | 'guest', n: Table) => { const id = store.d.me, up = (o: Partial<Net>) => setNet(x => x && tr.current === n ? { ...x, ...o } : x); let met = false; const l = new Link(role, {
      state: s => { n.follow(s); if (!met) { met = true; up({ met: true }); setLobby(false); } }, guest: p => n.heard(p), net: (c, direct) => up({ up: c, direct }), full: () => { up({ full: true }); keepNet(null); },
      bye: () => up({ gone: true }), twin: () => { if (tr.current !== n) return; home(); setErr('Cette partie est rouverte dans une autre fenêtre. Continue là-bas.'); setScr('online'); },
      peer: alive => { up(alive ? { alive, busy: '', gone: false } : { alive, busy: '' }); if (alive && role === 'host') { up({ met: true }); setLobby(false); if (!met) { met = true; sound.join(); } } if (!alive) n.link?.net(); n.hush(alive); n.publish(); },
    }, { id, prof: { p: n.p[n.me], pub: n.pub } }); n.link = l; n.alive = false; n.publish(); return l; };
  const watch = (n: Table, k: Kept) => { const f = () => { if (n.end && n.phase === 'fin' && !n.link) return; keepNet({ ...k, w: n.p[1 - n.me].id === '?' ? undefined : n.wire() }); }; f(); if (k.kind === 'code') n.on(f); else keepNet(null); };
  const host = (direct: boolean, old?: Kept) => {
    clear(); swap(null); const w = old?.w, code = direct ? '' : old?.code || newCode(), n = new Table(stage, { mode: 'host', me: 0, p: [store.prof(d.me), friend], r: d.rules, first: coin(d), kept: w });
    enter(n); setNet({ role: 'host', kind: direct ? 'direct' : 'code', code, up: 0, direct, alive: false, met: false }); setLobby(true); const l = link('host', n); if (direct) void invite(n); else { watch(n, { role: 'host', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const invite = async (n: Table) => { setNet(x => x && { ...x, code: '', err: undefined, busy: '' }); peer.current?.close(); const p = peer.current = new Peer(m => n.link?.incoming(m), () => n.link?.net()); try { const o = await p.offer(); if (peer.current === p) setNet(x => x && { ...x, code: o }); } catch { setNet(x => x && { ...x, err: 'Ce navigateur ne permet pas la liaison directe.' }); } };
  const accept = async (s: string) => { const p = peer.current, n = tr.current; if (!p || !n?.link) return; setNet(x => x && { ...x, busy: 'Connexion…' }); try { await p.accept(s.trim().replace(/^FL:/, '')); n.link.attach(p); setTimeout(() => { if (peer.current === p && !p.up()) setNet(x => x && { ...x, busy: 'La liaison directe n’a pas abouti. Mettez les deux téléphones sur le même Wi-Fi, puis recommencez.' }); }, 14000); } catch (e) { setNet(x => x && { ...x, busy: why(e) }); } };
  const join = (s: string, old?: Kept) => {
    s = s.trim(); if (/^FL:/.test(s)) { setErr('Ce code est une réponse : c’est ton ami qui doit le scanner.'); return; } const m = s.match(/direct-([A-Za-z0-9_-]+)/) || (s.length > 40 && !s.includes('partie-') ? [s, s] : null), code = m ? '' : cleanCode(s); if (!m && code.length !== 6) { setErr('Il faut les six caractères affichés chez ton ami.'); setScr('online'); return; }
    clear(); swap(null); const k = old || kept(), w = !m && k?.role === 'guest' && k.code === code ? k.w : undefined, n = new Table(stage, { mode: 'guest', me: 1, p: [friend, store.prof(store.d.me)], r: store.d.rules, kept: w }); if (!w) n.n = 0; enter(n); setNet({ role: 'guest', kind: m ? 'direct' : 'code', code: m ? m[1] : code, up: 0, direct: !!m, alive: false, met: false }); setLobby(true); const l = link('guest', n);
    if (m) { const p = peer.current = new Peer(x => l.incoming(x), () => l.net()); p.answer(m[1]).then(a => { l.attach(p); setNet(x => x && { ...x, answer: a }); }, e => setNet(x => x && { ...x, err: (e as Error).message === 'sens' ? 'Ce code est une réponse : c’est ton ami qui doit le scanner.' : 'Cette invitation n’est pas lisible. Demande-lui de la refaire.' })); }
    else { watch(n, { role: 'guest', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const far = () => { const k = kept(); if (!k) return; if (k.role === 'host') host(false, k); else join(k.code, k); };
  const relink = () => { if (!net || !tr.current) return; if (net.kind === 'code' || tr.current.alive) tr.current.resync(); else if (net.role === 'host') { setLobby(true); void invite(tr.current); } else { home(); setScr('online'); setErr('Demande à ton ami de toucher « Se reconnecter », puis scanne son nouveau code.'); } };
  const again = () => { if (!net) return; if (net.role === 'host') host(net.kind === 'direct'); else join(net.kind === 'direct' ? 'direct-' + net.code : net.code); };
  /* lien d'invitation */
  useEffect(() => { const f = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!/^(partie|direct)-/.test(h)) return; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* vue isolée */ } join(h); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const leave = () => { if (net?.met) setLobby(false); else { if (net?.role === 'host' || net?.full) keepNet(null); home(); setScr('online'); } };
  switch (scr) {
    case 'home': return <Home stage={stage} go={setScr} resume={resume} far={far} />; case 'setup': return <Setup back={home} start={local} />; case 'bot': return <Setup bot back={home} start={solo} />; case 'online': return <Online back={home} err={err} create={x => host(x)} join={x => join(x)} />;
    case 'style': return <StylePage stage={stage} back={home} />; case 'rules': return <RulesPage back={home} />; case 'history': return <History back={home} open={past} />; case 'settings': return <Settings back={home} />;
    case 'game': return t && (lobby && net ? <Lobby net={net} leave={leave} accept={s => void accept(s)} retry={again} /> : <GameScreen key={t.mode} t={t} stage={stage} net={net} relink={relink} invite={() => setLobby(true)} replay={replay} home={() => { const h = t.mode === 'revoir'; home(); if (h) setScr('history'); }} />);
  }
}

/* ——— démarrage ——— */
const boot = async () => {
  const cv = document.getElementById('scene') as HTMLCanvasElement, root = document.getElementById('app')!; let stage: Stage; if (!store.d.seen) { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; store.up({ seen: true, ...(calm ? { level: 1, ambient: false } : {}) }); }
  try { stage = new Stage(cv); } catch { root.innerHTML = '<main class="nogl"><h1>Fleet</h1><p>Ce navigateur n’affiche pas la 3D (WebGL). Mets-le à jour ou essaie avec un autre.</p></main>'; document.body.classList.add('ok'); return; }
  const size = () => stage.size(innerWidth, innerHeight); size(); addEventListener('resize', size); await Promise.race([document.fonts?.load('800 20px "Big Shoulders"'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  tolerant(); const q = location.search, probe = q.includes('essai') || q.includes('sonde'); if (probe) (window as any).fl = { stage, store }; createRoot(root).render(<App stage={stage} />); requestAnimationFrame(() => requestAnimationFrame(() => { document.body.classList.add('ok'); (window as any).pret = true; }));
  if (!inClaude() && 'serviceWorker' in navigator && isSecureContext && !probe) navigator.serviceWorker.register('sw.js').catch(() => { });
};
void boot();
