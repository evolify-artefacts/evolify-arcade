/* CHECKMATE — point d'entrée : relie les écrans, la scène et la liaison entre téléphones */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'; import { createRoot } from 'react-dom/client';
import { fromSan, kingOf, type Side } from './engine/chess.ts'; import { Game } from './engine/game.ts'; import { modeName } from './engine/modes.ts'; import { LEGENDS } from './content/legendes.ts'; import { Stage } from './scene/stage.ts'; import { getDecor } from './scene/themes.ts';
import { haptic, sound } from './audio/sound.ts'; import { clockOf, optOf, store, type Data, type Prof } from './store.ts'; import { Table } from './table.ts'; import { Link } from './net/link.ts'; import { Peer } from './net/rtc.ts'; import { cleanCode, inClaude, newCode } from './net/bus.ts';
import { Ava, Icon, Logo, tap, useStore } from './ui/kit.tsx'; import { GameScreen, type Extra } from './ui/game.tsx'; import { History, PUZZLES, Settings, Train } from './ui/more.tsx'; import { Lobby, Online, type Net } from './ui/online.tsx'; import { Setup } from './ui/setup.tsx'; import { StylePage } from './ui/style.tsx'; import { keepTaps } from './ui/touch.ts';

type Screen = 'home' | 'setup' | 'online' | 'game' | 'style' | 'train' | 'history' | 'settings';
const IMM = (() => { const g = new Game(); for (const s of LEGENDS[0].san.split(' ')) { const m = fromSan(g.now, s); if (m) g.play(m); } return g; })();
const NKEY = 'checkmate.partie'; interface Kept { role: 'host' | 'guest'; kind: Net['kind']; code: string; w?: ReturnType<Table['wire']> }
const kept = (): Kept | null => { try { return JSON.parse(localStorage.getItem(NKEY) || 'null'); } catch { return null; } }, keepNet = (k: Kept | null) => { try { if (k) localStorage.setItem(NKEY, JSON.stringify(k)); else localStorage.removeItem(NKEY); } catch { /* stockage refusé */ } };
const guestProf: Prof = { id: '?', name: 'Ton ami', av: 'pion' }, coin = (d: Data): Side => d.white === 'moi' ? 1 : d.white === 'autre' ? -1 : Math.random() < .5 ? 1 : -1;
const why = (e: unknown) => ({ noroom: 'La liaison entre téléphones n’est pas disponible dans cette vue. Ouvre le jeu dans l’app Claude ou sur son site.', insecure: 'Le jeu doit être ouvert en https pour relier deux téléphones.', norelay: 'Aucun relais n’est réglé : utilise la liaison sans serveur.', sens: 'Ce n’est pas le bon code : il faut scanner la réponse affichée chez ton ami.', perime: 'Cette réponse ne correspond pas à ton invitation. Recommencez du début.' } as Record<string, string>)[(e as Error)?.message] || 'Ce code n’est pas lisible. Réessaie.';

function Home({ stage, go, resume, far }: { stage: Stage; go: (s: Screen) => void; resume: () => void; far: () => void }) {
  const d = useStore(), hero = useRef<HTMLDivElement>(null), k = kept();
  useEffect(() => { const f = () => { const r = hero.current!.getBoundingClientRect(); stage.setInsets(0, 0, Math.round(innerHeight - r.bottom), 0); }, o = new ResizeObserver(f); o.observe(hero.current!); o.observe(document.body); f(); return () => o.disconnect(); }, []);
  useEffect(() => { let on = true; stage.onCue = () => { }; stage.setMarks({}); stage.setView({ flip: false, face: false, coords: false, plat: false, shot: 'accueil' }); const nap = (ms: number) => new Promise(r => setTimeout(r, ms));
    void (async () => { if (!d.level) { stage.setPosition(IMM.pos[36].b); return; } for (let first = true; on; first = false) { let i = first ? 5 : 0; stage.setPosition(IMM.pos[i].b); if (first) void stage.arrive(); await nap(first ? 1500 : 900); for (; i < IMM.moves.length && on; i++) { await stage.move(IMM.moves[i], IMM.pos[i + 1].b); if (on) await nap(620); } if (!on) return; await stage.topple(kingOf(IMM.now, -1)); await nap(4200); } })(); return () => { on = false; }; }, [d.level]);
  const T = ({ i, n, s, c }: { i: string; n: string; s: Screen; c: string }) => <button className={'tile ' + c} onClick={tap(() => go(s))}><Icon n={i} s={30} /><span>{n}</span></button>;
  return <main className="home"><h1 className="sr">Checkmate</h1><Logo /><div className="hero" ref={hero} />
    <div className="deck">{k && <button className="resume" onClick={tap(far)}><Icon n="wifi" /><span><b>Rejoindre ta partie en ligne</b></span><Icon n="next" /></button>}{!k && d.resume && <button className="resume" onClick={tap(resume)}>{d.resume.free ? <Icon n="flat" /> : <span className="duo"><Ava id={d.resume.w.av} s={34} /><Ava id={d.resume.b.av} s={34} /></span>}<span><b>Reprendre</b><small>{d.resume.free ? 'Échiquier libre' : `${d.resume.w.name || 'Joueur'} contre ${d.resume.b.name || 'Joueur'}`}{d.resume.s.opt?.mode ? `, ${modeName(d.resume.s.opt.mode)}` : ''}, coup {Math.ceil((d.resume.s.moves.length + 1) / 2)}</small></span><Icon n="next" /></button>}
      <nav className="tiles"><T i="phone" n="Un téléphone" s="setup" c="big a" /><T i="qr" n="Deux téléphones" s="online" c="big b" /><T i="bulb" n="S’entraîner" s="train" c="b" /><T i="cube" n="Style" s="style" c="a" /><T i="list" n="Parties" s="history" c="b" /><T i="menu" n="Réglages" s="settings" c="a" /></nav></div></main>;
}

function App({ stage }: { stage: Stage }) {
  const d = useStore(), [scr, setScr] = useState<Screen>('home'), [t, setT] = useState<Table | null>(null), [net, setNet] = useState<Net | null>(null), [err, setErr] = useState(''), [extra, setExtra] = useState<Extra | null>(null), [lobby, setLobby] = useState(false), peer = useRef<Peer | null>(null), tr = useRef<Table | null>(null); tr.current = t; { const c = (window as any).cm; if (c) c.t = t; }
  /* réglages vers la scène et le son */
  useLayoutEffect(() => { stage.level = d.level; stage.ambient = d.ambient; sound.set(d.sound, d.vol); haptic.on = d.haptic; stage.touch(3); }, [d.level, d.ambient, d.sound, d.vol, d.haptic]);
  useLayoutEffect(() => { stage.setLook(d.look); const c = getDecor(d.look.decor), r = document.documentElement.style; r.setProperty('--ink', c.ink); r.setProperty('--paper', c.paper); r.setProperty('--acc', c.acc); r.setProperty('--on', c.on); document.documentElement.dataset.dark = String(+c.dark); document.documentElement.style.colorScheme = c.dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.paper); }, [d.look]);
  useEffect(() => { const f = () => { stage.hold = innerWidth < 900 && !['home', 'game', 'style'].includes(scr) || (scr === 'game' && lobby && innerWidth < 900); stage.touch(3); }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [scr, lobby]);
  useEffect(() => { if (scr !== 'style') return; const f = () => { const e = document.querySelector('.page.style')?.getBoundingClientRect(); if (e) innerWidth >= 900 || innerWidth > innerHeight ? stage.setInsets(20, Math.round(innerWidth - e.left), 20, 20) : stage.setInsets(14, 0, Math.round(innerHeight - e.top), 0); }; stage.setView({ shot: 'vitrine' }); if (!tr.current) { stage.setPosition(IMM.pos[13].b); stage.setMarks({}); } f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [scr]);
  const swap = (n: Table | null) => { tr.current?.destroy(); tr.current = n; setT(n); }, clear = () => { peer.current?.close(); peer.current = null; setNet(null); setLobby(false); setErr(''); };
  const home = () => { const k = tr.current; if (k?.far && (k.g.res || !k.g.moves.length)) keepNet(null); if (k?.auto) void k.playAuto(false); swap(null); clear(); setExtra(null); setScr('home'); };
  const enter = (n: Table, show = true) => { swap(n); setScr('game'); if (show) { void stage.arrive(); sound.start(); } };
  /* ——— un téléphone ——— */
  const local = () => { const A = store.prof(d.me), B = store.prof(d.vs), me = coin(d); keepNet(null); clear(); enter(new Table(stage, { mode: 'local', w: me === 1 ? A : B, b: me === 1 ? B : A, clock: clockOf(d), opt: optOf(d, me) })); };
  const resume = () => { const r = d.resume; if (!r) return; try { enter(new Table(stage, { mode: r.free ? 'libre' : 'local', w: r.w, b: r.b, saved: r.s }), false); } catch { store.up({ resume: null }); } };
  /* ——— entraînement ——— */
  const free = () => enter(new Table(stage, { mode: 'libre', w: { id: 'w', name: 'Blancs', av: 'reine' }, b: { id: 'b', name: 'Noirs', av: 'mage' } }));
  const puzzle = (i: number) => { const p = PUZZLES[i], all = PUZZLES.filter(x => x.n === p.n), k = all.indexOf(p), n = tr.current?.mode === 'exercice' ? tr.current : new Table(stage, { mode: 'exercice', w: guestProf, b: guestProf }); if (n !== tr.current) enter(n, false); n.load(p); setExtra({ title: p.n === 1 ? 'Mat en un coup' : 'Mat en deux coups', note: `Exercice ${k + 1} sur ${all.length}`, next: () => { const later = [...all.slice(k + 1), ...all.slice(0, k)], nx = later.find(x => !store.d.done.includes(x.f)) || all[(k + 1) % all.length]; puzzle(PUZZLES.indexOf(nx)); } }); };
  const [from, setFrom] = useState<Screen>('home');
  const legend = (l: typeof LEGENDS[number]) => { const [w, b] = l.who.split(' contre '), n = new Table(stage, { mode: 'legende', w: { id: 'w', name: w, av: 'moustache' }, b: { id: 'b', name: b, av: 'mage' } }); enter(n, false); setExtra({ title: l.title, note: l.note }); void n.show(l.san.split(' '), fromSan).then(() => n.playAuto(true)); };
  const past = (h: Data['hist'][number]) => { const n = new Table(stage, { mode: 'legende', w: h.w, b: h.b, saved: h.s }); enter(n, false); setExtra({ title: `${h.w.name || 'Joueur'} contre ${h.b.name || 'Joueur'}`, note: 'Les blancs sont nommés en premier.' }); n.go(0); };
  /* ——— deux téléphones ——— */
  const link = (role: 'host' | 'guest', n: Table) => { const me = store.prof(store.d.me), up = (o: Partial<Net>) => setNet(x => x && tr.current === n ? { ...x, ...o } : x); let met = false; const l = new Link(role, {
      state: s => { n.follow(s); if (!met) { met = true; up({ met: true }); setLobby(false); } }, act: a => n.guestAct(a), guest: p => n.setGuest(p), net: (c, direct) => up({ up: c, direct }), full: () => { up({ full: true }); keepNet(null); },
      peer: alive => { up({ alive, busy: '' }); if (alive) { n.g.resume(); if (role === 'host') { up({ met: true }); setLobby(false); if (!met) { met = true; if (!n.g.moves.length) { void stage.arrive(); } sound.start(); } } } else { n.g.pause(); n.link?.net(); } n.marks(); n.sync(); n.emit(); },
    }, { id: me.id, prof: me }); n.link = l; return l; };
  const watchKeep = (n: Table, k: Kept) => { const f = () => { if (n.g.res) { keepNet(null); return; } keepNet({ ...k, w: k.role === 'host' ? n.wire() : undefined }); }; f(); if (k.kind === 'code') n.on(f); else keepNet(null); };
  const host = (direct: boolean, old?: Kept) => {
    clear(); const me = store.prof(d.me), c = coin(d), w = old?.w, code = direct ? '' : old?.code || newCode(), n = new Table(stage, w ? { mode: 'host', w: w.w, b: w.b, saved: w.s, hs: w.hs } : { mode: 'host', w: c === 1 ? me : guestProf, b: c === 1 ? guestProf : me, hs: c, clock: clockOf(d), opt: optOf(d, c) }); if (w) { n.sid = w.sid; n.score = w.sc; } n.g.pause();
    enter(n, false); setNet({ role: 'host', kind: direct ? 'direct' : 'code', code, up: 0, direct, alive: false, met: false }); setLobby(true); const l = link('host', n); n.sync(); if (direct) void invite(n); else { watchKeep(n, { role: 'host', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const invite = async (n: Table) => { setNet(x => x && { ...x, code: '', err: undefined, busy: '' }); peer.current?.close(); const p = peer.current = new Peer(m => n.link?.incoming(m), () => n.link?.net()); try { const o = await p.offer(); if (peer.current === p) setNet(x => x && { ...x, code: o }); } catch { setNet(x => x && { ...x, err: 'Ce navigateur ne permet pas la liaison directe.' }); } };
  const accept = async (s: string) => { const p = peer.current, n = tr.current; if (!p || !n?.link) return; setNet(x => x && { ...x, busy: 'Connexion…' }); try { await p.accept(s.trim().replace(/^CM:/, '')); n.link.attach(p); setTimeout(() => { if (peer.current === p && !p.up()) setNet(x => x && { ...x, busy: 'La liaison directe n’a pas abouti. Mettez les deux téléphones sur le même Wi-Fi, puis recommencez.' }); }, 14000); } catch (e) { setNet(x => x && { ...x, busy: why(e) }); } };
  const join = (s: string) => {
    s = s.trim(); if (/^CM:/.test(s)) { setErr('Ce code est une réponse : c’est ton ami qui doit le scanner.'); return; } const m = s.match(/direct-([A-Za-z0-9_-]+)/) || (s.length > 40 && !s.includes('partie-') ? [s, s] : null), code = m ? '' : cleanCode(s); if (!m && code.length !== 6) { setErr('Il faut les six caractères affichés chez ton ami.'); setScr('online'); return; }
    clear(); const me = store.prof(store.d.me), n = new Table(stage, { mode: 'guest', w: guestProf, b: me, hs: 1 }); n.sid = '?'; enter(n, false); setNet({ role: 'guest', kind: m ? 'direct' : 'code', code: m ? m[1] : code, up: 0, direct: !!m, alive: false, met: false }); setLobby(true); const l = link('guest', n);
    if (m) { const p = peer.current = new Peer(x => l.incoming(x), () => l.net()); p.answer(m[1]).then(a => { l.attach(p); setNet(x => x && { ...x, answer: a }); }, e => setNet(x => x && { ...x, err: (e as Error).message === 'sens' ? 'Ce code est une réponse : c’est ton ami qui doit le scanner.' : 'Cette invitation n’est pas lisible. Demande-lui de la refaire.' })); }
    else { watchKeep(n, { role: 'guest', kind: 'code', code }); l.open(code).catch(e => setNet(x => x && { ...x, err: why(e) })); }
  };
  const far = () => { const k = kept(); if (!k) return; if (k.role === 'host') host(false, k); else join(k.code); };
  const relink = () => { if (!net || !tr.current) return; if (net.kind === 'code') { tr.current.resync(); setLobby(net.role === 'host'); } else if (net.role === 'host') { setLobby(true); void invite(tr.current); } else { home(); setScr('online'); setErr('Demande à ton ami de toucher « Reconnecter », puis scanne son nouveau code.'); } };
  const again = () => { if (!net) return; if (net.role === 'host') host(net.kind === 'direct'); else join(net.kind === 'direct' ? 'direct-' + net.code : net.code); };
  /* lien d'invitation */
  useEffect(() => { const f = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!/^(partie|direct)-/.test(h)) return; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* vue isolée */ } join(h); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const style = () => { setFrom(scr); setScr('style'); }, leave = () => { if (net?.met) setLobby(false); else { if (net?.role === 'host' || net?.full) keepNet(null); home(); setScr('online'); } };
  switch (scr) {
    case 'home': return <Home stage={stage} go={s => { if (s === 'style') style(); else setScr(s); }} resume={resume} far={far} />;
    case 'setup': return <Setup back={home} start={local} />; case 'online': return <Online back={home} err={err} create={x => host(x)} join={join} />;
    case 'style': return <StylePage stage={stage} back={() => { if (from === 'game' && t) { setScr('game'); t.view(); } else home(); }} />;
    case 'train': return <Train back={home} puzzle={puzzle} free={free} legend={legend} />; case 'history': return <History back={home} open={past} />; case 'settings': return <Settings back={home} />;
    case 'game': return t && (lobby && net ? <Lobby net={net} leave={leave} accept={s => void accept(s)} retry={again} /> : <GameScreen key={t.v ? 'g' : 'g'} t={t} stage={stage} net={net} extra={extra} relink={relink} style={style} home={() => { const b = extra; home(); if (b) setScr(t.mode === 'exercice' ? 'train' : 'home'); }} />);
  }
}

/* ——— démarrage ——— */
const boot = async () => { keepTaps();
  const cv = document.getElementById('scene') as HTMLCanvasElement, root = document.getElementById('app')!; let stage: Stage; if (!store.d.seen) { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; store.up({ seen: true, ...(calm ? { level: 1, ambient: false } : {}) }); }
  try { stage = new Stage(cv); } catch { root.innerHTML = '<main class="nogl"><h1>Checkmate</h1><p>Ce navigateur n’affiche pas la 3D (WebGL). Mets-le à jour ou essaie avec un autre.</p></main>'; document.body.classList.add('ok'); return; }
  const size = () => stage.size(innerWidth, innerHeight); size(); addEventListener('resize', size); await Promise.race([document.fonts?.load('700 20px "Schibsted Grotesk"'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  createRoot(root).render(<App stage={stage} />); requestAnimationFrame(() => requestAnimationFrame(() => { document.body.classList.add('ok'); (window as any).ready = true; })); if (location.search.includes('essai')) (window as any).cm = { stage, store };
  if (!inClaude() && 'serviceWorker' in navigator && isSecureContext && !location.search.includes('essai')) navigator.serviceWorker.register('sw.js').catch(() => { });
};
void boot();
