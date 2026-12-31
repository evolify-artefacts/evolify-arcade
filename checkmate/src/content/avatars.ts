/* portraits : des pièces du jeu, photographiées sur fond uni */
import type { FormId } from '../scene/themes.ts';
export interface Av { id: string; n: string; f: FormId; m: string; s: 1 | -1; p: number; bg: string }
export const AVATARS: Av[] = [
  { id: 'licorne', n: 'Licorne', f: 'legende', m: 'feerie', s: 1, p: 2, bg: '#5a2f8f' }, { id: 'fusee', n: 'Fusée', f: 'orbite', m: 'vinyle', s: 1, p: 3, bg: '#23335e' }, { id: 'moustache', n: 'Roi à moustache', f: 'bouille', m: 'vinyle', s: 1, p: 6, bg: '#e8607c' }, { id: 'reine', n: 'Petite reine', f: 'bouille', m: 'vinyle', s: -1, p: 5, bg: '#ffd95e' },
  { id: 'samourai', n: 'Shogun', f: 'shogun', m: 'laque', s: -1, p: 6, bg: '#d9a08c' }, { id: 'ashigaru', n: 'Ashigaru', f: 'shogun', m: 'laque', s: 1, p: 1, bg: '#1d3f5e' }, { id: 'champignon', n: 'Champignon', f: 'legende', m: 'vinyle', s: 1, p: 1, bg: '#3f8f6a' }, { id: 'mage', n: 'Mage', f: 'legende', m: 'cosmos', s: -1, p: 3, bg: '#f2b36b' },
  { id: 'destrier', n: 'Destrier', f: 'forteresse', m: 'pierre', s: 1, p: 2, bg: '#7d1b16' }, { id: 'soleil', n: 'Roi Soleil', f: 'orbite', m: 'cosmos', s: 1, p: 6, bg: '#2a2155' }, { id: 'neon', n: 'Cheval néon', f: 'neon', m: 'led', s: -1, p: 2, bg: '#12283a' }, { id: 'braise', n: 'Braise', f: 'legende', m: 'givre', s: -1, p: 6, bg: '#8fc4dc' },
  { id: 'poney', n: 'Poney', f: 'bouille', m: 'vinyle', s: -1, p: 2, bg: '#ff9eb0' }, { id: 'pepite', n: 'Pépite', f: 'tournoi', m: 'or', s: 1, p: 5, bg: '#26342f' }, { id: 'glacon', n: 'Glaçon', f: 'facettes', m: 'cristal', s: 1, p: 2, bg: '#2b5a8a' }, { id: 'pion', n: 'Pion', f: 'tournoi', m: 'craie', s: 1, p: 1, bg: '#f0643c' },
];
export const avatar = (id: string) => AVATARS.find(a => a.id === id) || AVATARS[AVATARS.length - 1];
