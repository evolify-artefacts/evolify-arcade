/* MOTS D'ESPIONS — ce qui est privé le reste, même sur un canal que tout le monde entend.
   Chaque téléphone a une paire de clés (ECDH P-256). L'hôte et chaque invité en tirent une clé commune, à eux deux :
   la main d'un joueur et ses gestes ne circulent que chiffrés avec elle (AES-GCM). Avoir le code de la partie ne suffit pas à lire une main. */
const te = new TextEncoder(), td = new TextDecoder(), KEY = 'consigne.cle', EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, un = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export interface Keys { priv: CryptoKey; pub: string }
let mine: Promise<Keys> | null = null;
/** ma paire, gardée sur l'appareil pour retrouver ma place après un rechargement */
export const myKeys = () => mine ||= (async () => {
  if (!crypto?.subtle) throw new Error('insecure'); const raw = async (k: CryptoKey) => b64(new Uint8Array(await crypto.subtle.exportKey('raw', k)));
  try { const j = JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || 'null'); if (j) return { priv: await crypto.subtle.importKey('jwk', j.d, EC, false, ['deriveBits']), pub: j.p as string }; } catch { /* clé illisible : on en refait une */ }
  const k = await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair, pub = await raw(k.publicKey);
  try { const v = JSON.stringify({ d: await crypto.subtle.exportKey('jwk', k.privateKey), p: pub }); localStorage.setItem(KEY, v); sessionStorage.setItem(KEY, v); } catch { /* stockage refusé */ } return { priv: k.privateKey, pub };
})();
export async function pair(me: Keys, other: string): Promise<CryptoKey> { const o = await crypto.subtle.importKey('raw', un(other), EC, false, []), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: o }, me.priv, 256)), x = new Uint8Array(44); x.set(bits); x.set(te.encode('consigne.v1'), 32); return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', x), 'AES-GCM', false, ['encrypt', 'decrypt']); }
export async function seal(k: CryptoKey, o: unknown) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(JSON.stringify(o)))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); return b64(b); }
export async function unseal(k: CryptoKey, s: string): Promise<any> { const b = un(s); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)))); }
