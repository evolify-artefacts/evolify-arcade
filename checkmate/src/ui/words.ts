import type { Why } from '../engine/game.ts';
export const WHY: Record<Why, string> = { mat: 'Échec et mat', pat: 'Pat', materiel: 'Matériel insuffisant', cinq: 'Position répétée cinq fois', '75': '75 coups sans prise ni pion', triple: 'Position répétée trois fois', '50': '50 coups sans prise ni pion', accord: 'Accord mutuel', abandon: 'Abandon', temps: 'Temps écoulé', 'temps-materiel': 'Temps écoulé, mais mat impossible', colline: 'Roi au sommet', trois: 'Troisième échec' };
export const NAMES: Record<number, string> = { 1: 'pion', 2: 'cavalier', 3: 'fou', 4: 'tour', 5: 'dame', 6: 'roi' };
