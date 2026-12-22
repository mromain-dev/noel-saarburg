import { effetDuPassage } from '../gpu/passage/ouvrir';
import { effet3d } from '../gpu/puce';
import { effetDeLaRoute } from '../gpu/route';
import { effetDeLaVille } from '../gpu/ville/ouvrir';

/** Le soleil du matin, à la fin du vol de l'évasion (src/gpu/vol/), 8 ms par image au plus : une scène qui se regarde autant qu'elle se joue. */
export const soleilDuVol = () => effet3d('vol', async (puce) => (await import('../gpu/vol/soleil')).SoleilDuVol.faire(puce), 8);

/**
 * Les effets de la puce graphique, écran par écran (PLAN_3D.md). Chacun se charge à part, et seulement si l'appareil sait le jouer.
 * `annoncerLEcran` (preparer.ts) les appelle d'avance, pendant l'écran calme d'avant : leurs shaders se compilent et se mesurent sans se voir.
 */
const EFFETS: Record<string, () => Promise<unknown>> = {
  passage: effetDuPassage,
  ville: effetDeLaVille,
  route: effetDeLaRoute,
  evasion: soleilDuVol,
};

/** Prépare l'effet de l'écran `cle`, s'il en a un. */
export function prechauffer(cle: string | null): void {
  if (cle !== null) void EFFETS[cle]?.();
}
