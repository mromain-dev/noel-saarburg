import type { Atelier, Passe } from './puce';
import { avecLeSocle } from './socle';
import code from './lueur.wgsl?raw';

/** Le format des images de lumière : au-delà du blanc, et lissable partout. */
export const LUMIERE = 'rgba16float';

/**
 * La lueur (« bloom ») : ce qui brille déborde autour, en douceur. On lui donne une image de lumière seule (ce qui brille, sur du noir) ;
 * elle rend la même, étalée. À ajouter à l'image, avec retenue.
 */
export class Lueur {
  private constructor(
    private readonly atelier: Atelier,
    private readonly reduire: Passe,
    private readonly agrandir: Passe,
    private readonly descentes: Gpu[],
    private readonly montees: Gpu[],
  ) {}

  /** `l`, `h` : la taille de l'image de lumière ; `etages` : plus il y en a, plus la lueur est large. */
  static async faire(atelier: Atelier, l: number, h: number, etages = 5): Promise<Lueur> {
    const m = atelier.module(avecLeSocle(code));
    const [reduire, agrandir] = await Promise.all([atelier.plein(m, 'reduire', LUMIERE), atelier.plein(m, 'agrandir', LUMIERE)]);
    const vues = (de: number, n: number) => Array.from({ length: n }, (_, k) => atelier.texture(l >> (k + de), h >> (k + de), LUMIERE).vue);
    return new Lueur(atelier, reduire, agrandir, vues(1, etages), vues(1, etages - 1));
  }

  /** Étale la lumière de `source` ; rend la vue de la lueur, à demi-taille (à lire en lissant). La somme de ses étages : la doser. */
  passer(enc: Gpu, source: Gpu): Gpu {
    const { atelier: a, descentes: d, montees: m } = this;
    d.forEach((vue, k) => a.peindre(enc, this.reduire, vue, { 0: a.lisse, 1: k ? d[k - 1] : source }));
    for (let k = m.length - 1; k >= 0; k--) a.peindre(enc, this.agrandir, m[k], { 0: a.lisse, 1: m[k + 1] ?? d[k + 1], 2: d[k] });
    return m[0];
  }
}
