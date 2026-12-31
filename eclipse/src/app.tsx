/* ECLIPSE — point d'entrée : relie les écrans, la scène et la liaison entre téléphones */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'; import { createRoot } from 'react-dom/client';
import type { Side } from './engine/reversi.ts'; import { demoGame } from './content/demo.ts'; import { Stage } from './scene/stage.ts'; import { sky } from './scene/places.ts';
import { haptic, sound } from './audio/sound.ts'; import { clockOf, rulesOf, store, type Data, type Prof } from './store.ts'; import { Table } from './table.ts'; import { Link } from './net/link.ts'; import { Peer } from './net/rtc.ts'; import { cleanCode, inClaude, newCode } from './net/bus.ts';
import { Ava, Icon, Logo, tap, useStore } from './ui/kit.tsx'; import { GameScreen } from './ui/game.tsx'; import { History, Settings } from './ui/more.tsx'; import { Lobby, Online, type Net } from './ui/online.tsx'; import { LEVELS, Setup } from './ui/setup.tsx'; import { StylePage } from './ui/style.tsx'; import { Learn } from './ui/learn.tsx'; import { tolerant } from './ui/doigt.ts';

type Screen = 'home' | 'setup' | 'bot' | 'online' | 'game' | 'style' | 'learn' | 'history' | 'settings';
const NKEY = 'eclipse.partie'; interface Kept { role: 'host' | 'guest'; kind: Net['kind']; code: string; w?: ReturnType<Table['wire']> }
const kept = (): Kept | null => { try { return JSON.parse(localStorage.getItem(NKEY) || 'null'); } catch { return null; } }, keepNet = (k: Kept | null) => { try { if (k) localStorage.setItem(NKEY, JSON.stringify(k)); else localStorage.removeItem(NKEY); } catch { /* stockage refusé */ } };
const guestProf: Prof = { id: '?', name: 'Ton ami', av: 'satellite' }, coin = (d: Data): Side => d.first === 'moi' ? 1 : d.first === 'autre' ? -1 : Math.random() < .5 ? 1 : -1;
const why = (e: unknown) => ({ noroom: 'La liaison entre téléphones n’est pas disponible dans cette vue. Ouvre le jeu dans l’app Claude ou sur son site.', insecure: 'Le jeu doit être ouvert en https pour relier deux téléphones.', norelay: 'Aucun relais n’est réglé : utilise la liaison sans serveur.', sens: 'Ce n’est pas le bon code : il faut scanner la réponse affichée chez ton ami.', perime: 'Cette réponse ne correspond pas à ton invitation. Recommencez du début.' } as Record<string, string>)[(e as Error)?.message] || 'Ce code n’est pas lisible. Réessaie.';

const DEMO = demoGame();

function Home({ stage, go, resume, far }: { stage: Stage; go: (s: Screen) => void; resume: () => void; far: () => void }) {
  const d = useStore(), hero = useRef<HTMLDivElement>(null), k = kept(), r = d.resume;
  useEffect(() => { const f = () => { const r = hero.current!.getBoundingClientRect(); stage.setInsets(Math.round(r.top), Math.round(innerWidth - r.right), Math.round(innerHeight - r.bottom), 0); }, o = new ResizeObserver(f); o.observe(hero.current!); o.observe(document.body); f(); stage.onCue = () => { }; stage.setMarks({}); stage.setMode('mur'); return () => o.disconnect(); }, []);
  const T = ({ i, n, s }: { i: string; n: string; s: Screen }) => <button onClick={tap(() => go(s))}><Icon n={i} s={26} /><span>{n}</span></button>, drag = useRef(0);
  return <main className="home"><div className="hero" ref={hero} onPointerDown={e => { sound.unlock(); stage.poke(e.clientX, e.clientY); sound.flip(d.look.pair === 'metaux' ? 'metal' : 'verre', Math.random() * 6 | 0, 4); }} onPointerMove={e => { if (e.buttons && e.timeStamp - drag.current > 130) { drag.current = e.timeStamp; stage.poke(e.clientX, e.clientY); } }} />
    <div className="deck"><h1><Logo /></h1>
      {k ? <button className="resume" onClick={tap(far)}><Icon n="wifi" /><span><b>Rejoindre ta partie en ligne</b></span><Icon n="next" /></button> : r && <button className="resume" onClick={tap(resume)}><span className="duo"><Ava id={r.a.av} s={38} /><Ava id={r.b.av} s={38} /></span><span><b>Reprendre</b><small>{`${r.a.name || 'Joueur'} contre ${r.b.name || 'Joueur'}`}, coup {r.s.moves.length / 2 + 1}</small></span><Icon n="next" /></button>}
      <div className="moitie"><button onClick={tap(() => go('setup'))}><Icon n="phone" s={28} /><span>Un téléphone</span></button><button onClick={tap(() => go('online'))}><Icon n="qr" s={28} /><span>Deux téléphones</span></button></div>
      <nav className="petits"><T i="bot" n="Solo" s="bot" /><T i="learn" n="Apprendre" s="learn" /><T i="style" n="Style" s="style" /><T i="list" n="Parties" s="history" /><T i="menu" n="Réglages" s="settings" /></nav></div></main>;
}

function App({ stage }: { stage: Stage }) {
  const d = useStore(), [scr, setScr] = useState<Screen>('home'), [t, setT] = useState<Table | null>(null), [net, setNet] = useState<Net | null>(null), [err, setErr] = useState(''), [lobby, setLobby] = useState(false), [from, setFrom] = useState<Screen>('home'), peer = useRef<Peer | null>(null), tr = useRef<Table | null>(null); tr.current = t; { const c = (window as any).ec; if (c) c.t = t; }
  useLayoutEffect(() => { stage.level = d.level; stage.ambient = d.ambient; stage.speed = d.pace; stage.lean = d.tilt / 100; stage.hint = d.hint; stage.coord = d.coord; stage.big = d.disc; sound.set(d.sound, d.vol); haptic.on = d.haptic; stage.touch(3); }, [d.level, d.ambient, d.sound, d.vol, d.haptic, d.pace, d.tilt, d.hint, d.coord, d.disc]);
  useLayoutEffect(() => { stage.setLook(d.look); const s = sky(d.look.sky), r = document.documentElement.style; for (const [k, v] of Object.entries({ '--n0': s.n0, '--n1': s.n1, '--ni': s.ni, '--d0': s.d0, '--d1': s.d1, '--di': s.di, '--ac': s.ac, '--aci': s.aci, '--co': s.c })) r.setProperty(k, v); document.querySelector('meta[name=theme-color]')?.setAttribute('content', s.n0); }, [d.look]);
  useEffect(() => { const f = () => { stage.hold = innerWidth < 900 && !['home', 'game', 'style', 'learn'].includes(scr) || lobby; stage.touch(3); }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [scr, lobby]);
  /* écran Style : le plateau reste visible au-dessus */
  useEffect(() => { if (scr !== 'style') return; const f = () => { const e = document.querySelector('.page.style')?.getBoundingClientRect(); if (e) innerWidth >= 900 || innerWidth > innerHeight ? stage.setInsets(20, Math.round(innerWidth - e.left), 20, 20) : stage.setInsets(14, 0, Math.round(innerHeight - e.top), 0); }; stage.setMode('vitrine'); if (!tr.current) { stage.setBoard(8, []); stage.setPosition(DEMO.now.b); stage.setMarks({}); stage.setBalance(.5); stage.setView({ flat: false, top: 1 }); } else tr.current.view(); f(); addEventListener('resize', f); return () => { removeEventListener('resize', f); stage.setMode('jeu'); }; }, [scr]);
  const demo = () => { const g = DEMO, i = 30; stage.setBoard(8, []); stage.setPosition(g.pos[i].b); const m = [...Array(4)].map((_, k) => g.moves[i + k]).reduce((a, b) => b.flipped.length > a.flipped.length ? b : a), k = g.moves.indexOf(m); stage.setPosition(g.pos[k].b); void stage.drop(m.at, m.side, m.flipped, g.pos[k + 1].b); };
  const swap = (n: Table | null) => { tr.current?.destroy(); tr.current = n; setT(n); }, clear = () => { peer.current?.close(); peer.current = null; setNet(null); setLobby(false); setErr(''); };
  const home = () => { const k = tr.current; if (k?.far && (k.g.res || !k.g.moves.length)) keepNet(null); if (k?.auto) void k.play(false); swap(null); clear(); setScr('home'); };
  const enter = (n: Table, show = true) => { swap(n); setScr('game'); if (show) { void stage.arrive().then(() => { if (tr.current === n && !n.g.moves.length) n.opening(); }); sound.start(); } };
  /* ——— un téléphone, ou seul ——— */
  const local = () => { const A = store.prof(d.me), B = store.prof(d.vs), me = coin(d); keepNet(null); clear(); enter(new Table(stage, { mode: 'local', a: me === 1 ? A : B, b: me === 1 ? B : A, clock: clockOf(d), rules: rulesOf(d) })); };
  const solo = () => { const A = store.prof(d.me), L = LEVELS[d.bot - 1], B: Prof = { id: 'robot' + L.l, name: L.n, av: L.av }, me = coin(d); keepNet(null); clear(); enter(new Table(stage, { mode: 'bot', a: me === 1 ? A : B, b: me === 1 ? B : A, hs: me, bot: L.l, clock: clockOf(d), rules: rulesOf(d) })); };
  const resume = () => { const r = d.resume; if (!r) return; try { enter(new Table(stage, { mode: r.bot ? 'bot' : 'local', a: r.a, b: r.b, saved: r.s, bot: r.bot, hs: r.a.id.startsWith('robot') ? -1 : 1 }), false); } catch { store.up({ resume: null }); } };
  const past = (h: Data['hist'][number]) => { const n = new Table(stage, { mode: 'revoir', a: h.a, b: h.b, saved: h.s }); enter(n, false); n.go(0); };
  const learn = () => { clear(); swap(new Table(stage, { mode: 'lecon', a: guestProf, b: guestProf })); setScr('learn'); };
  /* ——— deux téléphones ——— */
  const link = (role: 'host' | 'guest', n: Table) => { const me = store.prof(store.d.me), up = (o: Partial<Net>) => setNet(x => x && tr.current === n ? { ...x, ...o } : x); let met = false; const l = new Link(role, {
      state: s => { n.follow(s); if (!met) { met = true; up({ met: true }); setLobby(false); } }, act: a => n.guestAct(a), guest: p => n.setGuest(p), net: (c, direct) => up({ up: c, direct }), full: () => { up({ full: true }); keepNet(null); },
      peer: alive => { up({ alive, busy: '' }); if (alive) { n.g.resume(); if (role === 'host') { up({ met: true }); setLobby(false); if (!met) { met = true; if (!n.g.moves.length) { void stage.arrive(); } sound.start(); } } } else { n.g.pause(); n.link?.net(); } n.sync(); n.heal(); },
    }, { id: me.id, prof: me }); n.link = l; return l; };
  const watchKeep = (n: Table, k: Kept) => { const f = () => { if (n.g.res) { keepNet(null); return; } keepNet({ ...k, w: k.role === 'host' ? n.wire() : undefined }); }; f(); if (k.kind === 'code') { n.on(f); const q = () => { if (n.dead) removeEventListener('pagehide', q); else f(); }; addEventListener('pagehide', q); } else keepNet(null); };
  const host = (direct: boolean, old?: Kept) => {
    clear(); const me = store.prof(d.me), c = coin(d), w = old?.w, code = direct ? '' : old?.code || newCode(), n = new Table(stage, w ? { mode: 'host', a: w.a, b: w.b, saved: w.s, hs: w.hs } : { mode: 'host', a: c === 1 ? me : guestProf, b: c === 1 ? guestProf : me, hs: c, clock: clockOf(d), rules: rulesOf(d) }); if (w) { n.sid = w.sid; n.score = w.sc; } n.g.pause();
    enter(n, false); setNet({ role: 'host', kind: direct ? 'direct' : 'code', code, up: 0, direct, alive: false, met: false }); setLobby(true); const l = link('host', n); n.sync(); if (direct) void invite(n); else { watchKeep(n, { role: 'host', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const invite = async (n: Table) => { setNet(x => x && { ...x, code: '', err: undefined, busy: '' }); peer.current?.close(); const p = peer.current = new Peer(m => n.link?.incoming(m), () => n.link?.net()); try { const o = await p.offer(); if (peer.current === p) setNet(x => x && { ...x, code: o }); } catch { setNet(x => x && { ...x, err: 'Ce navigateur ne permet pas la liaison directe.' }); } };
  const accept = async (s: string) => { const p = peer.current, n = tr.current; if (!p || !n?.link) return; setNet(x => x && { ...x, busy: 'Connexion…' }); try { await p.accept(s.trim().replace(/^EC:/, '')); n.link.attach(p); setTimeout(() => { if (peer.current === p && !p.up()) setNet(x => x && { ...x, busy: 'La liaison directe n’a pas abouti. Mettez les deux téléphones sur le même Wi-Fi, puis recommencez.' }); }, 14000); } catch (e) { setNet(x => x && { ...x, busy: why(e) }); } };
  const join = (s: string) => {
    s = s.trim(); if (/^EC:/.test(s)) { setErr('Ce code est une réponse : c’est ton ami qui doit le scanner.'); return; } const m = s.match(/direct-([A-Za-z0-9_-]+)/) || (s.length > 40 && !s.includes('partie-') ? [s, s] : null), code = m ? '' : cleanCode(s); if (!m && code.length !== 6) { setErr('Il faut les six caractères affichés chez ton ami.'); setScr('online'); return; }
    clear(); const me = store.prof(store.d.me), n = new Table(stage, { mode: 'guest', a: guestProf, b: me, hs: 1 }); n.sid = '?'; enter(n, false); setNet({ role: 'guest', kind: m ? 'direct' : 'code', code: m ? m[1] : code, up: 0, direct: !!m, alive: false, met: false }); setLobby(true); const l = link('guest', n);
    if (m) { const p = peer.current = new Peer(x => l.incoming(x), () => l.net()); p.answer(m[1]).then(a => { l.attach(p); setNet(x => x && { ...x, answer: a }); }, e => setNet(x => x && { ...x, err: (e as Error).message === 'sens' ? 'Ce code est une réponse : c’est ton ami qui doit le scanner.' : 'Cette invitation n’est pas lisible. Demande-lui de la refaire.' })); }
    else { watchKeep(n, { role: 'guest', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const far = () => { const k = kept(); if (!k) return; if (k.role === 'host') host(false, k); else join(k.code); };
  const relink = () => { if (!net || !tr.current) return; if (net.kind === 'code' || net.alive) tr.current.resync(); else if (net.role === 'host') { setLobby(true); void invite(tr.current); } else { home(); setScr('online'); setErr('Demande à ton ami de toucher « Se reconnecter », puis scanne son nouveau code.'); } };
  const again = () => { if (!net) return; if (net.role === 'host') host(net.kind === 'direct'); else join(net.kind === 'direct' ? 'direct-' + net.code : net.code); };
  /* lien d'invitation */
  useEffect(() => { const f = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!/^(partie|direct)-/.test(h)) return; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* vue isolée */ } join(h); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const style = () => { setFrom(scr); setScr('style'); }, leave = () => { if (net?.met) setLobby(false); else { if (net?.role === 'host' || net?.full) keepNet(null); home(); setScr('online'); } };
  switch (scr) {
    case 'home': return <Home stage={stage} go={s => { if (s === 'style') style(); else if (s === 'learn') learn(); else { /* on repart toujours du jeu d'origine */ if (s !== 'history' && s !== 'settings') store.up({ mode: 'classique' }); setScr(s); } }} resume={resume} far={far} />;
    case 'setup': return <Setup back={home} start={local} style={style} />; case 'bot': return <Setup bot back={home} start={solo} style={style} />; case 'online': return <Online style={style} back={home} err={err} create={x => host(x)} join={join} />;
    case 'style': return <StylePage stage={stage} demo={demo} back={() => { if (from === 'game' && t) { stage.setMode('jeu'); setScr('game'); t.fresh(); t.emit(); } else { home(); if (from !== 'home') setScr(from); } }} />;
    case 'history': return <History back={home} open={past} />; case 'settings': return <Settings back={home} />; case 'learn': return t && <Learn t={t} stage={stage} home={home} done={() => { store.up({ learnt: true }); home(); setScr('setup'); }} />;
    case 'game': return t && (lobby && net ? <Lobby net={net} leave={leave} accept={s => void accept(s)} retry={again} /> : <GameScreen t={t} stage={stage} net={net} relink={relink} invite={() => setLobby(true)} style={style} home={() => { const h = t.mode === 'revoir'; home(); if (h) setScr('history'); }} />);
  }
}

/* ——— démarrage ——— */
const boot = async () => {
  const cv = document.getElementById('scene') as HTMLCanvasElement, root = document.getElementById('app')!; let stage: Stage; if (!store.d.seen) { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; store.up({ seen: true, ...(calm ? { level: 1, ambient: false } : {}) }); }
  try { stage = new Stage(cv); } catch { root.innerHTML = '<main class="nogl"><h1>Eclipse</h1><p>Ce navigateur n’affiche pas la 3D (WebGL). Mets-le à jour ou essaie avec un autre.</p></main>'; document.body.classList.add('ok'); return; }
  const size = () => stage.size(innerWidth, innerHeight); size(); addEventListener('resize', size); await Promise.race([document.fonts?.load('700 20px Jost'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  stage.nums(); createRoot(root).render(<App stage={stage} />); requestAnimationFrame(() => requestAnimationFrame(() => { document.body.classList.add('ok'); (window as any).ready = true; })); if (location.search.includes('essai')) (window as any).ec = { stage, store };
  if (!inClaude() && 'serviceWorker' in navigator && isSecureContext && !location.search.includes('essai')) navigator.serviceWorker.register('sw.js').catch(() => { });
};
tolerant(); void boot();
