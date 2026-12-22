import { effetDuPassage } from '../gpu/passage/ouvrir';
import { effetDeLaVille } from '../gpu/ville/ouvrir';

/**
 * Les effets de la puce graphique, écran par écran (PLAN_3D.md). Chacun se charge à part, et seulement si l'appareil sait le jouer.
 * `annoncerLEcran` (preparer.ts) les appelle d'avance, pendant l'écran calme d'avant : leurs shaders se compilent et se mesurent sans se voir.
 */
const EFFETS: Record<string, () => Promise<unknown>> = {
  passage: effetDuPassage,
  ville: effetDeLaVille,
};

/** Prépare l'effet de l'écran `cle`, s'il en a un. */
export function prechauffer(cle: string | null): void {
  if (cle !== null) void EFFETS[cle]?.();
}
