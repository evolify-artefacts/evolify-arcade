/* CHECKMATE — le catalogue : formes, matières, plateaux, décors, ensembles. Que des données. */
import type { Skin } from './matter.ts';
export type FormId = 'tournoi' | 'epure' | 'facettes' | 'forteresse' | 'shogun' | 'neon' | 'bouille' | 'orbite' | 'legende' | 'ocean';
export type Fx = 'projection' | 'eclats' | 'fusion' | 'dissolution' | 'pop' | 'eau';
export type Snd = 'bois' | 'pierre' | 'metal' | 'verre' | 'synthe' | 'doux' | 'laque';
export interface Matter { id: string; n: string; w: Skin; b: Skin; aw: Skin; ab: Skin; fx: Fx; snd: Snd; spark: [string, string] }
export interface BoardDef { id: string; n: string; l: Skin; d: Skin; f: Skin; ink: string; sel: string; last: string; dot: string; /** couleur des cases possibles, si le vert habituel s'y perd */ go?: string; line?: string; snd: Snd }
export interface DecorDef { id: string; n: string; /** encre, papier, accent, texte sur accent */ ink: string; paper: string; acc: string; on: string; dark: boolean; key: string; keyI: number; env: number; dir: [number, number, number]; part?: 'poussiere' | 'petales' | 'pluie' | 'lucioles' | 'neige' | 'braises' | 'etoiles' | 'bulles' | 'embruns' | 'cendres'; exp?: number; /** le fond bouge : on le redessine en continu */ live?: boolean }

export const FORMS: { id: FormId; n: string }[] = [
  { id: 'tournoi', n: 'Tournoi' }, { id: 'epure', n: 'Épure' }, { id: 'facettes', n: 'Facettes' }, { id: 'forteresse', n: 'Forteresse' }, { id: 'shogun', n: 'Shogun' },
  { id: 'legende', n: 'Légende' }, { id: 'neon', n: 'Néon' }, { id: 'orbite', n: 'Orbite' }, { id: 'bouille', n: 'Bouille' }, { id: 'ocean', n: 'Océan' },
];
const OR: Skin = { k: 'metal', a: '#f0b648', b: '#ffdf8e', rough: .22, metal: 1 }, ARG: Skin = { k: 'metal', a: '#e9edf2', b: '#ffffff', rough: .2, metal: 1 };
export const MATTERS: Matter[] = [
  { id: 'craie', n: 'Craie et encre', w: { k: 'mat', a: '#f6ecdc', rough: .5, coat: .25 }, b: { k: 'mat', a: '#231c3a', rough: .42, coat: .5 }, aw: { k: 'mat', a: '#f0643c', rough: .45 }, ab: { k: 'mat', a: '#f0643c', rough: .45 }, fx: 'projection', snd: 'bois', spark: ['#fff3df', '#5a4b8a'] },
  { id: 'bois', n: 'Bois', w: { k: 'bois', a: '#e9bf80', b: '#b67c3f', rough: .42, coat: .35 }, b: { k: 'bois', a: '#6a3420', b: '#2c120b', rough: .4, coat: .45 }, aw: { k: 'bois', a: '#a86a35', b: '#7c4a22', rough: .4, coat: .3 }, ab: { k: 'bois', a: '#c98f55', b: '#8f5b2b', rough: .4, coat: .3 }, fx: 'projection', snd: 'bois', spark: ['#e9bf80', '#8a4a2c'] },
  { id: 'marbre', n: 'Marbre', w: { k: 'marbre', a: '#f1eeea', b: '#9a9aa2', rough: .2, coat: .4 }, b: { k: 'marbre', a: '#23262b', b: '#c9c4b8', rough: .18, coat: .5 }, aw: OR, ab: OR, fx: 'eclats', snd: 'pierre', spark: ['#ffffff', '#6b7078'] },
  { id: 'acier', n: 'Métal', w: { k: 'metal', a: '#c3cad2', b: '#f4f7fa', rough: .3, metal: 1 }, b: { k: 'metal', a: '#6e4a33', b: '#a2714c', rough: .36, metal: 1 }, aw: { k: 'metal', a: '#7d8791', rough: .4, metal: 1 }, ab: { k: 'metal', a: '#d59a62', rough: .25, metal: 1 }, fx: 'fusion', snd: 'metal', spark: ['#ffd9a0', '#ff8a3c'] },
  { id: 'or', n: 'Or', w: OR, b: { k: 'laque', a: '#15110f', b: '#f0b648', rough: .16, coat: 1 }, aw: { k: 'marbre', a: '#fff7ea', b: '#e2c17a', rough: .2 }, ab: OR, fx: 'fusion', snd: 'metal', spark: ['#ffe6a3', '#f0b648'] },
  { id: 'argent', n: 'Argent', w: ARG, b: { k: 'metal', a: '#3a4150', b: '#667089', rough: .26, metal: 1 }, aw: { k: 'cristal', a: '#8fc4ee', rough: .05 }, ab: ARG, fx: 'fusion', snd: 'metal', spark: ['#ffffff', '#a9c3e6'] },
  { id: 'cristal', n: 'Cristal', w: { k: 'cristal', a: '#f1fbff', rough: .04 }, b: { k: 'cristal', a: '#3c4f9e', rough: .04 }, aw: ARG, ab: ARG, fx: 'eclats', snd: 'verre', spark: ['#e8fbff', '#7f9bff'] },
  { id: 'cosmos', n: 'Cosmos', w: { k: 'cosmos', a: '#ecdcf6', b: '#8fb7f2', g: '#fff4cf', glow: .8, rough: .3 }, b: { k: 'cosmos', a: '#120f33', b: '#45206e', g: '#9fd8ff', glow: 1.7, rough: .3 }, aw: { k: 'neon', a: '#ffd27a', g: '#ffb63c', glow: .8, rough: .3 }, ab: { k: 'neon', a: '#7ad7ff', g: '#39b6ff', glow: .8, rough: .3 }, fx: 'dissolution', snd: 'synthe', spark: ['#fff4cf', '#8fc8ff'] },
  { id: 'pierre', n: 'Pierre taillée', w: { k: 'pierre', a: '#d9cbae', b: '#a8977a', rough: .85 }, b: { k: 'pierre', a: '#55585c', b: '#2d3034', rough: .8 }, aw: { k: 'metal', a: '#8d6a3a', rough: .45, metal: 1 }, ab: { k: 'metal', a: '#9b1f22', rough: .5, metal: .4 }, fx: 'eclats', snd: 'pierre', spark: ['#d9cbae', '#8a8f96'] },
  { id: 'laque', n: 'Laque', w: { k: 'laque', a: '#f5ead6', b: '#e2b65a', rough: .16, coat: 1 }, b: { k: 'laque', a: '#121013', b: '#d8a53d', rough: .12, coat: 1 }, aw: { k: 'laque', a: '#c8231d', b: '#f0b648', rough: .18, coat: 1 }, ab: OR, fx: 'dissolution', snd: 'laque', spark: ['#ffd9dc', '#f0b648'] },
  { id: 'feerie', n: 'Jade et améthyste', w: { k: 'jade', a: '#cdeed6', b: '#66bf97', rough: .16, coat: .6 }, b: { k: 'jade', a: '#4b1f78', b: '#8c4bc4', rough: .14, coat: .6 }, aw: OR, ab: OR, fx: 'dissolution', snd: 'verre', spark: ['#c9ffe0', '#d79bff'] },
  { id: 'givre', n: 'Glace et lave', w: { k: 'glace', a: '#c8ecff', b: '#7cc0ee', rough: .12 }, b: { k: 'lave', a: '#1e1615', b: '#3a2a26', g: '#ff5a14', glow: 2.6, rough: .85 }, aw: { k: 'cristal', a: '#ffffff', rough: .05 }, ab: { k: 'neon', a: '#ff7a1a', g: '#ff4a00', glow: 1.3, rough: .4 }, fx: 'eclats', snd: 'verre', spark: ['#dff6ff', '#ff7a2a'] },
  { id: 'led', n: 'Cyberpunk', w: { k: 'neon', a: '#c9d6e6', g: '#19e3ff', glow: .75, rough: .3, metal: .4 }, b: { k: 'neon', a: '#17131f', g: '#ff2f8e', glow: 1.05, rough: .25, metal: .5 }, aw: { k: 'neon', a: '#19e3ff', g: '#19e3ff', glow: 1.5 }, ab: { k: 'neon', a: '#ff2f8e', g: '#ff2f8e', glow: 1.5 }, fx: 'dissolution', snd: 'synthe', spark: ['#19e3ff', '#ff2f8e'] },
  { id: 'vinyle', n: 'Cartoon', w: { k: 'vinyle', a: '#ffd95e', rough: .3, coat: .8 }, b: { k: 'vinyle', a: '#5b46d6', rough: .3, coat: .8 }, aw: { k: 'vinyle', a: '#ff7a59', rough: .3, coat: .8 }, ab: { k: 'vinyle', a: '#3fd0c0', rough: .3, coat: .8 }, fx: 'pop', snd: 'doux', spark: ['#ffd95e', '#8a78ff'] },
  { id: 'mat', n: 'Minimalisme', w: { k: 'mat', a: '#f5f5f3', rough: .75 }, b: { k: 'mat', a: '#1b1c1e', rough: .7 }, aw: { k: 'mat', a: '#c9c9c5', rough: .7 }, ab: { k: 'mat', a: '#4a4c50', rough: .7 }, fx: 'fusion', snd: 'doux', spark: ['#ffffff', '#777777'] },
  { id: 'cuir', n: 'Cuir', w: { k: 'cuir', a: '#f0c793', b: '#d9a468', rough: .5, coat: .2, scale: .62 }, b: { k: 'cuir', a: '#4a2a22', b: '#2a1713', rough: .42, coat: .3, scale: .62 }, aw: { k: 'metal', a: '#d9a648', b: '#f4d58c', rough: .28, metal: 1 }, ab: { k: 'metal', a: '#d9a648', b: '#f4d58c', rough: .28, metal: 1 }, fx: 'projection', snd: 'doux', spark: ['#f0c088', '#b5693c'] },
  { id: 'velours', n: 'Velours', w: { k: 'velours', a: '#f2e3cf', b: '#d9bfa0', rough: .95 }, b: { k: 'velours', a: '#7c1230', b: '#3d0719', rough: .95 }, aw: OR, ab: OR, fx: 'dissolution', snd: 'doux', spark: ['#fff0d8', '#e0486c'] },
  { id: 'porcelaine', n: 'Porcelaine', w: { k: 'faience', a: '#fbfaf5', b: '#2456b8', rough: .14, coat: 1, glow: .85 }, b: { k: 'faience', a: '#173a86', b: '#e8f0ff', rough: .14, coat: 1, glow: .42 }, aw: { k: 'laque', a: '#1d4aa3', b: '#1d4aa3', rough: .15, coat: 1 }, ab: OR, fx: 'eclats', snd: 'verre', spark: ['#ffffff', '#6f9bff'] },
  { id: 'bronze', n: 'Bronze', w: { k: 'bronze', a: '#e0a566', b: '#f0cf9a', rough: .30, metal: 1 }, b: { k: 'bronze', a: '#3f2c20', b: '#2f7f70', rough: .36, metal: .9 }, aw: { k: 'metal', a: '#8a5a30', b: '#b98046', rough: .3, metal: 1 }, ab: { k: 'metal', a: '#e0a566', rough: .3, metal: 1 }, fx: 'fusion', snd: 'metal', spark: ['#ffd9a0', '#7fe0c8'] },
  { id: 'carbone', n: 'Carbone', w: { k: 'laque', a: '#f3f5f6', b: '#ffffff', rough: .22, coat: 1 }, b: { k: 'carbone', a: '#4b5057', b: '#0c0d10', rough: .35, coat: 1 }, aw: { k: 'laque', a: '#e3262e', rough: .2, coat: 1 }, ab: { k: 'laque', a: '#e3262e', rough: .2, coat: 1 }, fx: 'eclats', snd: 'synthe', spark: ['#ffffff', '#ff5a5a'] },
  { id: 'eau', n: 'Eau vive', w: { k: 'eau', a: '#cff6fb', b: '#9be4f2', rough: .06 }, b: { k: 'eau', a: '#0d4f9a', b: '#0a2c66', rough: .06 }, aw: { k: 'mat', a: '#ff7a5c', rough: .35, coat: .6 }, ab: { k: 'mat', a: '#ff7a5c', rough: .35, coat: .6 }, fx: 'eau', snd: 'verre', spark: ['#d6fbff', '#3f9cff'] },
  { id: 'nacre', n: 'Nacre et corail', w: { k: 'nacre', a: '#fdf4ee', b: '#bfe8ea', rough: .16, coat: 1 }, b: { k: 'nacre', a: '#0f4c5c', b: '#5a5fc0', rough: .16, coat: 1 }, aw: { k: 'mat', a: '#ff6f5e', rough: .3, coat: .7 }, ab: { k: 'mat', a: '#ff6f5e', rough: .3, coat: .7 }, fx: 'eau', snd: 'verre', spark: ['#ffe9df', '#58d0d8'] },
  { id: 'glacee', n: 'Crème glacée', w: { k: 'glacee', a: '#fff0cf', b: '#ff5f8a', rough: .5, coat: .3 }, b: { k: 'glacee', a: '#5a2f20', b: '#ff8fae', rough: .4, coat: .5 }, aw: { k: 'vinyle', a: '#ff7f9f', rough: .25, coat: 1 }, ab: { k: 'vinyle', a: '#ffd36b', rough: .25, coat: 1 }, fx: 'fusion', snd: 'doux', spark: ['#fff0cf', '#a35a3c'] },
];
export const BOARDS: BoardDef[] = [
  { id: 'terre', n: 'Terre et sable', l: { k: 'mat', a: '#ecd2ae', rough: .7 }, d: { k: 'mat', a: '#b4694c', rough: .7 }, f: { k: 'mat', a: '#2a2145', rough: .5, coat: .4 }, ink: '#f3d9b4', sel: '#2a2145', last: '#ffc23d', dot: '#2a2145', snd: 'bois' },
  { id: 'noyer', n: 'Noyer et érable', l: { k: 'bois', a: '#e8c28b', b: '#cf9c5f', rough: .5, coat: .3 }, d: { k: 'bois', a: '#8a5230', b: '#5e3219', rough: .5, coat: .3 }, f: { k: 'bois', a: '#4c2716', b: '#2c140a', rough: .42, coat: .5 }, ink: '#e8c28b', sel: '#3f7d4e', last: '#f2c94c', dot: '#2f6b40', snd: 'bois' },
  { id: 'carrare', n: 'Marbre', l: { k: 'marbre', a: '#f2efe9', b: '#b9b9bd', rough: .16 }, d: { k: 'marbre', a: '#5d6d69', b: '#c7d2cb', rough: .16 }, f: { k: 'marbre', a: '#1f2524', b: '#93a19b', rough: .16 }, ink: '#e9e3d2', sel: '#d8a53d', last: '#e9c66a', dot: '#14302a', snd: 'pierre' },
  { id: 'atelier', n: 'Acier brossé', l: { k: 'metal', a: '#d3d9de', b: '#f2f5f7', rough: .42, metal: .9 }, d: { k: 'metal', a: '#6d7883', b: '#8a96a1', rough: .4, metal: .9 }, f: { k: 'metal', a: '#23282d', b: '#39424a', rough: .35, metal: 1 }, ink: '#dfe4e8', sel: '#ff7a1a', last: '#ffb066', dot: '#ff7a1a', snd: 'metal' },
  { id: 'palais', n: 'Ivoire et or', l: { k: 'marbre', a: '#fbf4e6', b: '#e3cb95', rough: .18 }, d: { k: 'laque', a: '#241a17', b: '#f0b648', rough: .16 }, f: OR, ink: '#2c1a08', sel: '#f0b648', last: '#f7cf6b', dot: '#d08a1c', line: '#f0b648', snd: 'pierre' },
  { id: 'verre', n: 'Verre', l: { k: 'cristal', a: '#e6f4fa', rough: .06 }, d: { k: 'cristal', a: '#5b7fae', rough: .06 }, f: { k: 'cristal', a: '#26407a', rough: .05 }, ink: '#ffffff', sel: '#ff7d6b', last: '#ffd27a', dot: '#132447', line: '#ffffff', snd: 'verre' },
  { id: 'galaxie', n: 'Galaxie', l: { k: 'cosmos', a: '#8f86d8', b: '#c4a5ea', g: '#fff', glow: .5, rough: .3 }, d: { k: 'cosmos', a: '#1c1a4d', b: '#43226f', g: '#bfe2ff', glow: 1, rough: .3 }, f: { k: 'cosmos', a: '#0a0a22', b: '#1c1440', g: '#ffffff', glow: 1.4, rough: .25 }, ink: '#d9d2ff', sel: '#5ef0ff', last: '#ffd27a', dot: '#ffffff', line: '#8d7bff', snd: 'synthe' },
  { id: 'dalles', n: 'Dalles du château', l: { k: 'pierre', a: '#c9bfa8', b: '#9c917a', rough: .9 }, d: { k: 'pierre', a: '#6a6660', b: '#494641', rough: .9 }, f: { k: 'pierre', a: '#3b3936', b: '#282624', rough: .9 }, ink: '#c9bfa8', sel: '#b3261e', last: '#d9a441', dot: '#7d1b16', snd: 'pierre' },
  { id: 'tatami', n: 'Laque rouge', l: { k: 'laque', a: '#efdfc0', b: '#d8b46a', rough: .3 }, d: { k: 'laque', a: '#a81f1a', b: '#e0a040', rough: .22, coat: .6 }, f: { k: 'laque', a: '#141014', b: '#d8a53d', rough: .14, coat: 1 }, ink: '#e0b45a', sel: '#1d3f5e', last: '#ffcf5a', dot: '#141014', line: '#d8a53d', snd: 'laque' },
  { id: 'mousse', n: 'Forêt', l: { k: 'pierre', a: '#dfe3b5', b: '#b7c58a', rough: .9 }, d: { k: 'pierre', a: '#4f8357', b: '#335f41', rough: .9 }, f: { k: 'bois', a: '#5c3f27', b: '#382413', rough: .7 }, ink: '#e6e8bf', sel: '#7a3cc0', last: '#ffd95e', dot: '#4b1f78', go: '#b56bff', snd: 'bois' },
  { id: 'grille', n: 'Grille néon', l: { k: 'neon', a: '#3a3f63', g: '#000000', rough: .22, metal: .5 }, d: { k: 'neon', a: '#12121f', g: '#000000', rough: .2, metal: .5 }, f: { k: 'neon', a: '#0a0a14', g: '#000000', rough: .2, metal: .6 }, ink: '#19e3ff', sel: '#f6ff3c', last: '#8a5cff', dot: '#19e3ff', line: '#19e3ff', snd: 'synthe' },
  { id: 'gouter', n: 'Sucre glace', l: { k: 'vinyle', a: '#fff3e2', rough: .4, coat: .4 }, d: { k: 'vinyle', a: '#ff9eb0', rough: .4, coat: .4 }, f: { k: 'vinyle', a: '#e8607c', rough: .35, coat: .6 }, ink: '#fff3e2', sel: '#3fb8c0', last: '#ffd95e', dot: '#a8264a', snd: 'doux' },
  { id: 'papier', n: 'Papier', l: { k: 'mat', a: '#f4f4f2', rough: .9 }, d: { k: 'mat', a: '#b4b8bd', rough: .9 }, f: { k: 'mat', a: '#e2e3e3', rough: .9 }, ink: '#54585d', sel: '#2456ff', last: '#ffd84a', dot: '#33373c', snd: 'doux' },
  { id: 'tournoi', n: 'Tapis de club', l: { k: 'mat', a: '#eeeed2', rough: .8 }, d: { k: 'mat', a: '#5f8a4c', rough: .8 }, f: { k: 'mat', a: '#33502a', rough: .8 }, ink: '#eeeed2', sel: '#e08a1c', last: '#f5e663', dot: '#22381b', go: '#2fb4ff', snd: 'doux' },
  { id: 'cuir', n: 'Cuir cousu', l: { k: 'cuir', a: '#ecd0a8', b: '#d9b485', rough: .55, scale: .5 }, d: { k: 'cuir', a: '#84492b', b: '#673520', rough: .5, scale: .5 }, f: { k: 'cuir', a: '#33201a', b: '#1d110d', rough: .42, coat: .3, scale: .5 }, ink: '#e6c497', sel: '#2a6b58', last: '#ffc94d', dot: '#1d110d', line: '#e8b765', snd: 'doux' },
  { id: 'lagon', n: 'Lagon', l: { k: 'eau', a: '#e4f8f2', b: '#c2ece6', rough: .14, glow: .22 }, d: { k: 'eau', a: '#2596b4', b: '#177a9f', rough: .14, glow: .34 }, f: { k: 'mat', a: '#f2dfba', rough: .8 }, ink: '#17566b', sel: '#ff7a5c', last: '#ffe07a', dot: '#0a3a55', go: '#ff8a1f', line: '#f7ffff', snd: 'verre' },
  { id: 'faience', n: 'Faïence bleue', l: { k: 'marbre', a: '#fbfaf4', b: '#b4cbee', rough: .16, coat: .8 }, d: { k: 'marbre', a: '#6e97d2', b: '#cfe0f8', rough: .16, coat: .8 }, f: { k: 'laque', a: '#16336f', b: '#e2b65a', rough: .18, coat: 1 }, ink: '#eaf1ff', sel: '#e9a02f', last: '#ffd35c', dot: '#16336f', line: '#f3e7cd', snd: 'verre' },
  { id: 'velours', n: 'Velours', l: { k: 'velours', a: '#e2c9a0', b: '#c7a878', rough: .95 }, d: { k: 'velours', a: '#1f6b52', b: '#114334', rough: .95 }, f: { k: 'bois', a: '#5a2c18', b: '#30140a', rough: .35, coat: .7 }, ink: '#ecd3a4', sel: '#d8a53d', last: '#ffd35c', dot: '#0c2c22', go: '#ff9a2f', line: '#d8a53d', snd: 'doux' },
  { id: 'chocolat', n: 'Chocolat', l: { k: 'vinyle', a: '#f7e6c8', rough: .3, coat: .5 }, d: { k: 'vinyle', a: '#8a5236', rough: .28, coat: .6 }, f: { k: 'vinyle', a: '#4a2618', rough: .25, coat: .8 }, ink: '#f7e6c8', sel: '#ff7f9f', last: '#ffd36b', dot: '#4a2618', snd: 'doux' },
];
export const DECORS: DecorDef[] = [
  { id: 'horizon', n: 'Horizon', ink: '#1d1830', paper: '#fbf0de', acc: '#1d1830', on: '#fff4e2', dark: false, key: '#ffe2bd', keyI: 3.0, env: .85, dir: [-5, 7, -3.4] },
  { id: 'cabinet', n: 'Bibliothèque', ink: '#fbeeda', paper: '#2b1a12', acc: '#f2c078', on: '#2b160a', dark: true, key: '#ffd9a8', keyI: 3.0, env: .75, dir: [-5, 8, 2], part: 'poussiere' },
  { id: 'galerie', n: 'Galerie', ink: '#22262b', paper: '#ffffff', acc: '#22262b', on: '#ffffff', dark: false, key: '#ffffff', keyI: 2.3, env: .95, dir: [-4, 9, 3] },
  { id: 'orbite', n: 'En orbite', ink: '#f1efff', paper: '#141433', acc: '#ffd27a', on: '#231505', dark: true, key: '#fff0d6', keyI: 3.1, env: 1.0, dir: [6, 6, -3], part: 'etoiles' },
  { id: 'donjon', n: 'Donjon', ink: '#fbe9cf', paper: '#231c1a', acc: '#ff9a4a', on: '#2a1002', dark: true, key: '#ffb46e', keyI: 3.6, env: .8, dir: [-5, 6, -2], part: 'braises' },
  { id: 'kyoto', n: 'Kyoto', ink: '#fdeee6', paper: '#3a1f33', acc: '#ffb7b2', on: '#3a1020', dark: true, key: '#ffe0d2', keyI: 3.0, env: .95, dir: [4, 8, -3], part: 'petales' },
  { id: 'clairiere', n: 'Clairière', ink: '#f3fbe6', paper: '#12332c', acc: '#ffe27a', on: '#1f2a08', dark: true, key: '#fff3c4', keyI: 3.0, env: .85, dir: [3, 9, -2], part: 'lucioles' },
  { id: 'neocite', n: 'Néo-cité', ink: '#eaf6ff', paper: '#171428', acc: '#19e3ff', on: '#04222a', dark: true, key: '#bfe6ff', keyI: 2.3, env: 1.15, dir: [-3, 8, 3], part: 'pluie' },
  { id: 'nuages', n: 'Dans les nuages', ink: '#23335e', paper: '#ffffff', acc: '#e8607c', on: '#ffffff', dark: false, key: '#fff6e6', keyI: 2.6, env: 1.0, dir: [-4, 9, 2] },
  { id: 'aurore', n: 'Aurore polaire', ink: '#ecfbff', paper: '#0f2a40', acc: '#a4f5d0', on: '#062a22', dark: true, key: '#dff3ff', keyI: 2.5, env: 1.0, dir: [-4, 8, -3], part: 'neige' },
  { id: 'lagon', n: 'Lagon', ink: '#083a4d', paper: '#f3fffb', acc: '#ff6f5e', on: '#2b0703', dark: false, key: '#fff4d8', keyI: 3.0, env: 1.0, dir: [-4, 9, -3], part: 'embruns', live: true },
  { id: 'abysses', n: 'Sous la mer', ink: '#e4fbff', paper: '#06303f', acc: '#ff8f6b', on: '#2b0d03', dark: true, key: '#c9f4ff', keyI: 2.9, env: 1.1, dir: [-2, 9, -2], part: 'bulles', live: true },
  { id: 'bassin', n: 'Bassin aux carpes', ink: '#f3fbef', paper: '#0f3430', acc: '#ff8d5a', on: '#2a0f03', dark: true, key: '#fff2d6', keyI: 3.0, env: .95, dir: [4, 9, -2], part: 'petales', live: true },
  { id: 'tempete', n: 'Tempête', ink: '#eaf2f7', paper: '#1b2a36', acc: '#ffd25e', on: '#241a02', dark: true, key: '#dcecf7', keyI: 2.7, env: 1.05, dir: [-4, 8, 2], part: 'pluie', live: true },
  { id: 'volcan', n: 'Volcan', ink: '#ffeadc', paper: '#2a1417', acc: '#ff7a3a', on: '#2b0a02', dark: true, key: '#ffc9a0', keyI: 3.2, env: .9, dir: [5, 7, -3], part: 'cendres', live: true },
  { id: 'dunes', n: 'Dunes la nuit', ink: '#eef0ff', paper: '#1c2148', acc: '#ffd58a', on: '#2a1a02', dark: true, key: '#d9e2ff', keyI: 2.9, env: 1.0, dir: [-5, 8, -2], part: 'etoiles' },
  { id: 'salon', n: 'Salon de cuir', ink: '#fbeedd', paper: '#2a1712', acc: '#e8b765', on: '#2a1504', dark: true, key: '#ffdcb0', keyI: 3.1, env: .85, dir: [4, 8, 2], part: 'braises', live: true },
  { id: 'studio', n: 'Studio', ink: '#f2f2f0', paper: '#232426', acc: '#f2f2f0', on: '#17181a', dark: true, key: '#ffffff', keyI: 2.8, env: .8, dir: [-4, 9, 3] },
];
export interface SetDef { id: string; n: string; f: FormId; m: string; b: string; d: string }
export const SETS: SetDef[] = [
  { id: 'horizon', n: 'Horizon', f: 'tournoi', m: 'craie', b: 'terre', d: 'horizon' },
  { id: 'bois', n: 'Bois', f: 'tournoi', m: 'bois', b: 'noyer', d: 'cabinet' },
  { id: 'marbre', n: 'Marbre', f: 'tournoi', m: 'marbre', b: 'carrare', d: 'galerie' },
  { id: 'metal', n: 'Métal', f: 'facettes', m: 'acier', b: 'atelier', d: 'studio' },
  { id: 'cristal', n: 'Cristal', f: 'facettes', m: 'cristal', b: 'verre', d: 'aurore' },
  { id: 'or', n: 'Or', f: 'tournoi', m: 'or', b: 'palais', d: 'cabinet' },
  { id: 'argent', n: 'Argent', f: 'tournoi', m: 'argent', b: 'carrare', d: 'studio' },
  { id: 'cosmos', n: 'Cosmos', f: 'orbite', m: 'cosmos', b: 'galaxie', d: 'orbite' },
  { id: 'moyen-age', n: 'Moyen Âge', f: 'forteresse', m: 'pierre', b: 'dalles', d: 'donjon' },
  { id: 'fantasy', n: 'Fantasy', f: 'legende', m: 'feerie', b: 'mousse', d: 'clairiere' },
  { id: 'samurai', n: 'Samouraï', f: 'shogun', m: 'laque', b: 'tatami', d: 'kyoto' },
  { id: 'cyberpunk', n: 'Cyberpunk', f: 'neon', m: 'led', b: 'grille', d: 'neocite' },
  { id: 'cartoon', n: 'Cartoon', f: 'bouille', m: 'vinyle', b: 'gouter', d: 'nuages' },
  { id: 'minimalisme', n: 'Minimalisme', f: 'epure', m: 'mat', b: 'papier', d: 'galerie' },
  { id: 'givre', n: 'Glace et lave', f: 'legende', m: 'givre', b: 'dalles', d: 'aurore' },
  { id: 'lagon', n: 'Lagon', f: 'ocean', m: 'nacre', b: 'lagon', d: 'lagon' },
  { id: 'abysses', n: 'Sous la mer', f: 'ocean', m: 'eau', b: 'lagon', d: 'abysses' },
  { id: 'cuir', n: 'Cuir', f: 'tournoi', m: 'cuir', b: 'cuir', d: 'salon' },
  { id: 'porcelaine', n: 'Porcelaine', f: 'tournoi', m: 'porcelaine', b: 'faience', d: 'bassin' },
  { id: 'bronze', n: 'Bronze', f: 'forteresse', m: 'bronze', b: 'dalles', d: 'volcan' },
  { id: 'velours', n: 'Velours', f: 'legende', m: 'velours', b: 'velours', d: 'cabinet' },
  { id: 'carbone', n: 'Carbone', f: 'facettes', m: 'carbone', b: 'atelier', d: 'tempete' },
  { id: 'glacier', n: 'Crème glacée', f: 'bouille', m: 'glacee', b: 'chocolat', d: 'nuages' },
  { id: 'club', n: 'Club', f: 'tournoi', m: 'mat', b: 'tournoi', d: 'studio' },
];
const by = <X extends { id: string }>(l: X[]) => (id: string) => l.find(x => x.id === id) || l[0];
export const getMatter = by(MATTERS), getBoard = by(BOARDS), getDecor = by(DECORS), getForm = by(FORMS), getSet = by(SETS);
