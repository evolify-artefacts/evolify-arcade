/* ECLIPSE — les portraits : seize petits astres, décrits en quelques mots et dessinés en SVG par ui/kit.tsx */
export interface Av { id: string; n: string; /** fond, corps, ombre, détail */ c: [string, string, string, string]; /** ce qui entoure ou couvre l'astre */ k: 'rayons' | 'croissant' | 'anneau' | 'flammes' | 'comete' | 'crateres' | 'bandes' | 'glace' | 'terre' | 'trou' | 'etoile' | 'satellite' | 'nuage' | 'coeur' | 'pixels' | 'eclipse'; /** yeux, bouche */ y: 0 | 1 | 2 | 3 | 4 | 5; m: 0 | 1 | 2 | 3 | 4 | 5 }
export const AVATARS: Av[] = [
  { id: 'soleil', n: 'Soleil', c: ['#20232b', '#ffc02e', '#f59a12', '#ff8a1f'], k: 'rayons', y: 0, m: 1 }, { id: 'lune', n: 'Lune', c: ['#f2c14a', '#e9edf6', '#bcc5da', '#a9b3cb'], k: 'croissant', y: 1, m: 0 },
  { id: 'saturne', n: 'Saturne', c: ['#5b2a86', '#f7cfa0', '#e3a970', '#ff6f61'], k: 'anneau', y: 2, m: 2 }, { id: 'braise', n: 'Braise', c: ['#ffd9a8', '#e8401f', '#b52510', '#ffb02e'], k: 'flammes', y: 3, m: 3 },
  { id: 'comete', n: 'Comète', c: ['#1b3a8f', '#c9f1ff', '#8fd3f2', '#ffffff'], k: 'comete', y: 0, m: 4 }, { id: 'caillou', n: 'Caillou', c: ['#8fd6b4', '#7d7f8c', '#5d5f6c', '#4a4c58'], k: 'crateres', y: 4, m: 0 },
  { id: 'jupiter', n: 'Jupiter', c: ['#0f5e66', '#f0b083', '#d9835a', '#fbe3c8'], k: 'bandes', y: 5, m: 5 }, { id: 'givre', n: 'Givre', c: ['#ff7f8e', '#d7f4ff', '#9bd9ee', '#ffffff'], k: 'glace', y: 1, m: 3 },
  { id: 'terre', n: 'Terre', c: ['#ffb7a1', '#3f9be8', '#2476c4', '#58c472'], k: 'terre', y: 0, m: 1 }, { id: 'trou', n: 'Trou noir', c: ['#ff9a3c', '#17131f', '#000000', '#ffe3a1'], k: 'trou', y: 3, m: 0 },
  { id: 'etoile', n: 'Étoile', c: ['#3a2f9b', '#ffe45c', '#f5bd1e', '#fff6bf'], k: 'etoile', y: 5, m: 1 }, { id: 'satellite', n: 'Satellite', c: ['#ffd53d', '#aab4c4', '#7c879b', '#2f6fdb'], k: 'satellite', y: 2, m: 0 },
  { id: 'venus', n: 'Vénus', c: ['#4b1d3f', '#ff8fb1', '#ef5f8e', '#ffd6e2'], k: 'nuage', y: 1, m: 5 }, { id: 'coeur', n: 'Naine rouge', c: ['#ffe7ea', '#ef3b57', '#c11f3f', '#ffb3c0'], k: 'coeur', y: 5, m: 2 },
  { id: 'bit', n: 'Bit', c: ['#19c3a6', '#6a3df0', '#4a23c0', '#c7b5ff'], k: 'pixels', y: 4, m: 4 }, { id: 'eclipse', n: 'Éclipse', c: ['#d8dbe3', '#1a1c24', '#0c0d12', '#ff4a3d'], k: 'eclipse', y: 0, m: 2 },
];
