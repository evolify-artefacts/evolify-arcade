/* CHECKMATE — coups serrés pour l'envoi : quatre lettres chacun, promotion en majuscule */
export const shortMoves = (m: string[]) => m.map(x => x.slice(0, 4) + x.slice(4).toUpperCase()).join('');
export const longMoves = (s: string) => (s.match(/[a-h][1-8][a-h][1-8][QRBN]?/g) || []).map(x => x.toLowerCase());
