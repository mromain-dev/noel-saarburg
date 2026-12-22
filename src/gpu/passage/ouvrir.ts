import { effet3d } from '../puce';
import type { DisquetteEn3D } from './disquette';

/** La disquette en trois dimensions du passage, ou `null` : la disquette en polygones reste. 8 ms : on la regarde, on ne joue pas. */
export const effetDuPassage = (): Promise<DisquetteEn3D | null> => effet3d('passage', async (puce) => (await import('./disquette')).DisquetteEn3D.faire(puce), 8);
