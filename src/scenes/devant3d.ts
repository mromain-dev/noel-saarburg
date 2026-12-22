import type * as Phaser from 'phaser';
import { H, W } from '../config';
import { type Effet3D, Garde, choixDeLa3D, eteindre } from '../gpu/puce';

/**
 * L'image d'un effet de la puce, posée par-dessus l'image peinte d'un écran. Tant qu'il n'y a pas d'effet, elle est cachée :
 * l'écran est exactement celui d'avant. À créer dans `create()`, après l'image peinte.
 *
 *   this.devant = new Devant3D(this, 'ville', effetDeLaVille());   // la promesse de l'effet, ou null
 *   …dans dessiner() :
 *   const effet = this.devant.effet;                               // null : on peint comme avant
 *   if (effet) { effet.dessiner(…); this.devant.montrer(effet.toile); } else this.devant.cacher();
 *   …dans update(_, delta) : this.devant.surveiller(delta);        // éteint l'effet si l'appareil peine
 */
export class Devant3D<T extends Effet3D & { readonly atelier: { readonly puce: { readonly perdue: boolean } } }> {
  private pret: T | null = null;
  private readonly texture: Phaser.Textures.CanvasTexture;
  readonly image: Phaser.GameObjects.Image;
  private readonly garde = new Garde();
  private readonly force = choixDeLa3D(window.location.search) === 'oui';

  constructor(
    scene: Phaser.Scene,
    private readonly nom: string,
    promesse: Promise<T | null>,
  ) {
    const cle = `${nom}-3d`;
    if (scene.textures.exists(cle)) scene.textures.remove(cle);
    const toile = document.createElement('canvas');
    toile.width = W;
    toile.height = H;
    // Personne ne relit cette toile : elle peut rester sur la puce graphique.
    toile.getContext('2d', { willReadFrequently: false });
    this.texture = scene.textures.addCanvas(cle, toile)!;
    this.image = scene.add.image(0, 0, cle).setOrigin(0).setVisible(false);
    void promesse.then((effet) => (this.pret = effet));
  }

  /** L'effet, s'il est prêt et si la puce est toujours là. */
  get effet(): T | null {
    if (this.pret?.atelier.puce.perdue) this.pret = null;
    return this.pret;
  }

  /** Recopie l'image de l'effet, tout de suite après son dessin. */
  montrer(source: CanvasImageSource): void {
    const ctx = this.texture.context;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(source, 0, 0);
    this.texture.refresh();
    this.image.setVisible(true);
  }

  cacher(): void {
    this.image.setVisible(false);
  }

  /** À chaque image de l'écran, avec le temps écoulé en ms : si l'appareil peine pendant que l'effet se voit, il s'éteint. */
  surveiller(delta: number): void {
    if (!this.image.visible || this.force || !this.garde.image(delta)) return;
    eteindre(this.nom);
    this.pret = null;
    this.cacher();
  }
}
