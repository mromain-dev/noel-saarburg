import { effet3d } from '../puce';
import type { EffetDeLaVille } from './effet';

/** Ce qu'une image de l'effet peut coûter à la puce pendant qu'on joue, en millisecondes. */
const BUDGET = 5;

/** L'air et la neige de la ville, ou `null` : la ville se dessine alors comme avant. Chargé seulement si l'appareil sait le jouer. */
export const effetDeLaVille = (): Promise<EffetDeLaVille | null> => effet3d('ville', async (puce) => (await import('./effet')).EffetDeLaVille.faire(puce), BUDGET);

/** Combien de pas l'effet met à venir la première fois : la neige du processeur lui laisse la place flocon par flocon. */
export const PAS_DU_FONDU = 40;
/** La part de l'effet, `pas` pas après sa première image. */
export const fondu = (pas: number): number => Math.min(1, Math.max(0, pas / PAS_DU_FONDU));
