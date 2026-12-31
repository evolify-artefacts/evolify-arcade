import { choose } from './engine/bot.ts';
self.onmessage = (e: MessageEvent) => { const { id, p, r, l, ms } = e.data; (self as unknown as Worker).postMessage({ id, at: choose(p, r, l, ms) }); };
