import { H, W } from '../config';
import { DECOR } from '../titre/decorDuJeu';

/**
 * La séquence titre du studio en gros pixels, calculée en 3D, dans le jeu (docs/titre.md, « Dans le jeu »).
 * Elle demande WebGPU et une puce assez rapide. Sinon, rien ne se voit : `ouvrirLeTitre` rend `null`,
 * et la séquence peinte (src/titre/rendu.ts) joue à sa place.
 */

/** Ce que ce fichier demande au moteur (src/titre3d/moteur.ts), pour se tester sans carte graphique. */
export interface MoteurDuTitre {
  readonly simulee: boolean;
  readonly device: { lost: Promise<unknown>; destroy(): void };
  echauffer(): Promise<number>;
  recommencer(t: number): void;
  avancer(t: number, dt: number): void;
}

export interface TitreEnPixels {
  /** L'image de l'instant, en 456 × 256, à recopier tout de suite après `dessiner`. */
  readonly image: CanvasImageSource;
  /** Le navigateur a repris la puce graphique : plus rien ne se dessine. */
  perdu: boolean;
  /** Repart du début : `t` en secondes de musique, -1 avant l'appui. */
  recommencer(t: number): void;
  dessiner(t: number, dt: number): void;
}

/** Au-delà de cette durée pour une image du moment le plus lourd, en millisecondes, la puce ne tiendrait pas soixante images par seconde. */
export const LENTEUR = 12;
/** Le jeu charge ses images pendant la mesure, et peut la fausser : on garde la meilleure de plusieurs. */
const MESURES = 5;

/**
 * « ?titre=peint » : toujours la séquence peinte ; « ?titre=pixels » : la version en pixels même si la puce est lente ;
 * d'ordinaire, au choix de l'appareil.
 */
export function choixDuTitre(adresse: string): 'peint' | 'pixels' | 'auto' {
  const choix = new URLSearchParams(adresse).get('titre');
  return choix === 'peint' || choix === 'pixels' ? choix : 'auto';
}

/** Ouvre le moteur, prépare ses shaders, mesure la puce. `null` : la séquence peinte jouera. */
export async function ouvrirLeTitre(ouvrir: () => Promise<{ moteur: MoteurDuTitre; image: CanvasImageSource }>, force = false): Promise<TitreEnPixels | null> {
  try {
    const { moteur, image } = await ouvrir();
    /** Un moteur qui lâche figerait le jeu (Phaser ne redemande l'image suivante qu'après `update`) : la séquence peinte reprend, comme si la puce était perdue. */
    const tenter = (geste: () => void) => {
      try {
        geste();
      } catch {
        titre.perdu = true;
      }
    };
    const titre: TitreEnPixels = {
      image,
      perdu: false,
      recommencer: (t) => tenter(() => moteur.recommencer(t)),
      dessiner: (t, dt) => tenter(() => moteur.avancer(t, dt)),
    };
    void moteur.device.lost.then(() => (titre.perdu = true));
    // Une puce simulée par le processeur ne se mesure même pas.
    let ms = moteur.simulee && !force ? NaN : Infinity;
    for (let i = 0; i < MESURES && ms > LENTEUR && !(force && i); i++) ms = Math.min(ms, await moteur.echauffer());
    if (titre.perdu) return null;
    if (!force && !(ms <= LENTEUR)) {
      moteur.device.destroy();
      return null;
    }
    titre.recommencer(-1);
    return titre.perdu ? null : titre;
  } catch {
    return null;
  }
}

let ouverture: Promise<TitreEnPixels | null> | null = null;

/**
 * La séquence en pixels, ouverte une seule fois pour tout le jeu : le chargement l'appelle le premier, pour qu'elle soit prête
 * quand le logo commence. Si la puce a été reprise entre-temps (le jeu en arrière-plan sur un téléphone), elle se rouvre.
 */
export async function titreEnPixels(): Promise<TitreEnPixels | null> {
  const choix = choixDuTitre(window.location.search);
  if (choix === 'peint' || !(navigator as { gpu?: unknown }).gpu) return null;
  const rouvrir = () =>
    ouvrirLeTitre(async () => {
      const [{ Moteur }, { DecorPuce }] = await Promise.all([import('./moteur'), import('./decorPuce')]);
      const toile = document.createElement('canvas');
      toile.width = W;
      toile.height = H;
      const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
      return { moteur: await Moteur.ouvrir(toile, { calme, hdr: false, dansLeJeu: true, decor: new DecorPuce(DECOR) }), image: toile };
    }, choix === 'pixels');
  ouverture ??= rouvrir();
  const titre = await ouverture;
  return titre?.perdu ? (ouverture = rouvrir()) : titre;
}
