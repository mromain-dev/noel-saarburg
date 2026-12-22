import { effet3d } from '../puce';
import type { EffetDeLaRoute } from './effet';

/** Ce qu'une image peut coûter à la puce, en millisecondes : on joue, la fluidité passe avant (PLAN_3D.md). */
const BUDGET = 5;

/** La lumière et la neige de la route, ou `null` : l'image peinte joue alors seule, comme avant. */
export const effetDeLaRoute = (): Promise<EffetDeLaRoute | null> => effet3d('route', async (puce) => (await import('./effet')).EffetDeLaRoute.faire(puce), BUDGET);
