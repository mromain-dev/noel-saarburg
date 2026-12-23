import commun from './commun.wgsl?raw';
import objets from './objets.wgsl?raw';
import code from './decor.wgsl?raw';
import { type DecorDuJeu, PAR_LUMIERE, Plateau } from './decor';
import { trier } from './mode';

/**
 * Le décor d'un jeu, dessiné par la puce graphique dans la scène du logo : la même caméra, la même profondeur
 * (il passe derrière les lettres, puis devant), la même lueur. Le moteur (moteur.ts) l'appelle à quatre moments ;
 * sans décor, il ne fait rien de plus. Seulement en gros pixels : les pages à part n'ont pas de décor.
 */

/** Ce que le moteur prête au décor pour se préparer. */
export interface Etabli {
  readonly device: Gpu;
  readonly modules: Record<string, Gpu>;
  tampon(donnees: ArrayBufferView | number, usage: number): Gpu;
  /** Prépare un shader d'objet : son nom, son module, ses deux points d'entrée, les ressources qu'il lit, ses réglages. */
  objet(nom: string, module: string, vs: string, fs: string, liens: readonly number[], plus: Gpu): Promise<void>;
  flottants(...n: number[]): Gpu;
}
type Poser = (nom: string, plus?: Record<number, Gpu>) => void;

/** Les ressources du décor, par leur numéro dans les shaders. */
const [ETATS, MATIERES, LUEURS] = [6, 9, 10];

export class DecorPuce {
  readonly plateau: Plateau;
  private device: Gpu;
  private formes: { points: Gpu; indices: Gpu; nombre: number; cerne: boolean }[] = [];
  private tampons: Record<'etats' | 'matieres' | 'points' | 'traits', Gpu> = { etats: null, matieres: null, points: null, traits: null };

  constructor(readonly decor: DecorDuJeu) {
    this.plateau = new Plateau(decor);
  }

  async preparer(o: Etabli): Promise<void> {
    const { STORAGE, VERTEX, INDEX } = GPUBufferUsage;
    this.device = o.device;
    this.formes = this.decor.formes.map(({ forme, cerne }) => ({ points: o.tampon(forme.points, VERTEX), indices: o.tampon(forme.indices, INDEX), nombre: forme.indices.length, cerne: !!cerne }));
    const range = (donnees: ArrayBufferView | number) => ({ buffer: o.tampon(donnees, STORAGE) });
    const { etats, points, traits } = this.plateau;
    this.tampons = { etats: range(etats.byteLength), matieres: range(new Float32Array(this.decor.matieres.flat())), points: range(points.byteLength), traits: range(traits.byteLength) };
    const texte = commun + objets + code;
    o.modules.decor = o.device.createShaderModule({ code: import.meta.env.DEV ? trier(texte) : texte });
    const additif = { srcFactor: 'one', dstFactor: 'one' };
    const points7 = o.flottants(3, 3, 1);
    await Promise.all([
      o.objet('solides', 'decor', 'vsSolide', 'fsSolide', [0, ETATS, MATIERES], { points: points7, ecrit: true }),
      o.objet('cernes', 'decor', 'vsCerne', 'fsContour', [0, ETATS], { points: points7, ecrit: true }),
      o.objet('points', 'decor', 'vsPoint', 'fsLutin', [0, LUEURS], { forme: 'triangle-strip', melange: additif }),
      o.objet('rais', 'decor', 'vsRai', 'fsTrait', [0, LUEURS], { forme: 'line-list', melange: additif }),
    ]);
  }

  /** Pose le décor de l'instant, et corrige le cadre du moteur `c` : la neige, et la lampe qui passe devant le logo. */
  cadrer(c: Float32Array, t: number): void {
    const { plateau: p, tampons } = this;
    p.placer(t);
    if (!this.decor.neige) c[43] = c[50] = 0;
    // La lampe prend la place du plus vieux des six chocs, éteint depuis longtemps ; une force de moins de 0 la dore.
    if (p.lampe.force > 0) c.set([p.lampe.x, p.lampe.y, 0, p.lampe.doree ? -p.lampe.force : p.lampe.force], 72);
    const ecrire = (tampon: Gpu, donnees: Float32Array, n: number) => n && this.device.queue.writeBuffer(tampon.buffer, 0, donnees, 0, n);
    ecrire(tampons.etats, p.etats, p.etats.length);
    ecrire(tampons.points, p.points, p.nPoints * PAR_LUMIERE);
    ecrire(tampons.traits, p.traits, p.nTraits * PAR_LUMIERE);
  }

  /** Ce qui cache : les formes et leur cerne. */
  solides(passe: Gpu, poser: Poser): void {
    const { plateau: p, tampons } = this;
    const dessiner = (nom: string, plus: Record<number, Gpu>, fois: number) => {
      let pret = false;
      this.formes.forEach((f, k) => {
        if (!p.comptes[k] || (fois > 1 && !f.cerne)) return;
        if (!pret) poser(nom, plus);
        pret = true;
        passe.setVertexBuffer(0, f.points);
        passe.setIndexBuffer(f.indices, 'uint32');
        passe.drawIndexed(f.nombre, p.comptes[k] * fois, 0, 0, p.debuts[k] * fois);
      });
    };
    dessiner('solides', { [ETATS]: tampons.etats, [MATIERES]: tampons.matieres }, 1);
    dessiner('cernes', { [ETATS]: tampons.etats }, 4);
  }

  /** Ce qui brille, après le ciel et les étoiles. */
  lumieres(passe: Gpu, poser: Poser): void {
    const { plateau: p, tampons } = this;
    if (p.nTraits) {
      poser('rais', { [LUEURS]: tampons.traits });
      passe.draw(2, p.nTraits);
    }
    if (p.nPoints) {
      poser('points', { [LUEURS]: tampons.points });
      passe.draw(4, p.nPoints);
    }
  }
}
