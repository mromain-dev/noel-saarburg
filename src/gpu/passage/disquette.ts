import { type EtatDuPassage, RITUEL, etatDuPassage, planDuPassage, tempsEnCours } from '../../passage/passage';
import type { Trait } from '../../vectoriel/moteur';
import { Atelier, type Passe, type Puce } from '../puce';
import { avecLeSocle } from '../socle';
import { HAUTEUR, LARGEUR, etiquetteEnTemps } from './etiquette';
import { FENETRE, FINESSE, maillage } from './forme';
import { GRAINS, GRAINS_DEVANT, NOMBRES_DU_CADRE, NOMBRES_PAR_GRAIN, cadreDuPassage, traine } from './lumiere';
import code from './passage.wgsl?raw';

/** L'image fine de la disquette : des couleurs d'écran, prêtes à moyenner. */
const COULEUR = 'rgba8unorm';

/**
 * La disquette du passage, dessinée par la puce : un objet éclairé, sa traîne de poussière d'or, son halo, la lueur du lecteur.
 * Deux passes : la disquette seule, quatre fois plus fine, dans une petite fenêtre ; puis tout, à la taille du jeu,
 * sur du transparent : l'image peinte reste dessous.
 */
export class DisquetteEn3D {
  private readonly cadre = new Float32Array(NOMBRES_DU_CADRE);
  /** Le pas du rituel à la dernière image avant l'appui : la poussière continue de là. */
  private appui: number = RITUEL.pret;
  /** L'étiquette déjà envoyée à la puce. */
  private traits: readonly Trait[] | null = null;

  private constructor(
    readonly atelier: Atelier,
    private readonly passes: { objet: Passe; grains: Passe; composer: Passe },
    private readonly tampons: { cadre: Gpu; sommets: Gpu; triangles: Gpu; grains: Gpu },
    private readonly nombre: number,
    private readonly dessin: { texture: Gpu; vue: Gpu },
    private readonly fine: Gpu,
  ) {}

  static async faire(puce: Puce): Promise<DisquetteEn3D> {
    const a = new Atelier(puce);
    const module = a.module(avecLeSocle(code));
    const { sommets, triangles } = maillage();
    const flottants = (pas: number, tailles: number[], stepMode = 'vertex') => {
      let offset = 0;
      const attributes = tailles.map((n, shaderLocation) => {
        const place = { shaderLocation, offset, format: `float32x${n}` };
        offset += n * 4;
        return place;
      });
      return { arrayStride: pas * 4, stepMode, attributes };
    };
    const faire = (vertex: object, entree: string, format: string, topology: string, pose: boolean) => {
      const m = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
      return a.device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module, ...vertex },
        fragment: { module, entryPoint: entree, targets: [{ format, ...(pose ? { blend: { color: m, alpha: m } } : {}) }] },
        // La coque est convexe : sans les faces de dos, rien ne se cache derrière rien.
        primitive: { topology, cullMode: pose ? 'none' : 'back', frontFace: 'ccw' },
      });
    };
    const [objet, grains, composer] = await Promise.all([
      faire({ entryPoint: 'objet', buffers: [flottants(6, [3, 3])] }, 'matiere', COULEUR, 'triangle-list', false),
      faire({ entryPoint: 'grain', buffers: [flottants(NOMBRES_PAR_GRAIN, [4, 4], 'instance')] }, 'poudre', a.format, 'triangle-strip', true),
      faire({ entryPoint: 'cadre' }, 'composer', a.format, 'triangle-strip', true),
    ]);
    const { VERTEX, INDEX, UNIFORM } = GPUBufferUsage;
    return new DisquetteEn3D(
      a,
      { objet, grains, composer },
      { cadre: a.tampon(NOMBRES_DU_CADRE * 4, UNIFORM), sommets: a.tampon(sommets, VERTEX), triangles: a.tampon(triangles, INDEX), grains: a.tampon(traine(), VERTEX) },
      triangles.length,
      a.texture(LARGEUR, HAUTEUR, COULEUR),
      a.texture(FENETRE * FINESSE, FENETRE * FINESSE, COULEUR).vue,
    );
  }

  /** L'image la plus lourde : la disquette de face, en plein vol, sa traîne derrière elle. */
  essayer(): void {
    const e = etatDuPassage(planDuPassage('route-1', 'relais', { existe: () => true }));
    e.rang = e.plan.temps.findIndex((t) => t.nom === 'disquette');
    e.pas = RITUEL.auLecteur - 8;
    this.dessiner(e);
  }

  /** L'image du passage, sur la toile de l'atelier. */
  dessiner(e: EtatDuPassage): void {
    const { atelier: a, passes, tampons } = this;
    if (e.plan.etiquette !== this.traits) {
      this.traits = e.plan.etiquette;
      a.envoyer(this.dessin.texture, etiquetteEnTemps(this.traits), LARGEUR * 4, LARGEUR, HAUTEUR);
    }
    if (tempsEnCours(e).nom === 'disquette') this.appui = e.pas;
    a.device.queue.writeBuffer(tampons.cadre, 0, cadreDuPassage(e, this.appui, this.cadre));
    const lien = { buffer: tampons.cadre };
    const enc = a.device.createCommandEncoder();
    const passe = (view: Gpu) => enc.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] });

    const p = passe(this.fine);
    p.setPipeline(passes.objet);
    p.setBindGroup(0, a.groupe(passes.objet, { 0: lien, 1: this.dessin.vue }));
    p.setVertexBuffer(0, tampons.sommets);
    p.setIndexBuffer(tampons.triangles, 'uint16');
    p.drawIndexed(this.nombre);
    p.end();

    const q = passe(a.ecran());
    const poussiere = (nombre: number, premier: number) => {
      q.setPipeline(passes.grains);
      q.setBindGroup(0, a.groupe(passes.grains, { 0: lien }));
      q.setVertexBuffer(0, tampons.grains);
      q.draw(4, nombre, 0, premier);
    };
    poussiere(GRAINS - GRAINS_DEVANT, 0);
    q.setPipeline(passes.composer);
    q.setBindGroup(0, a.groupe(passes.composer, { 0: lien, 2: this.fine, 3: a.lisse }));
    q.draw(4);
    poussiere(GRAINS_DEVANT, GRAINS - GRAINS_DEVANT);
    q.end();
    a.device.queue.submit([enc.finish()]);
  }
}
