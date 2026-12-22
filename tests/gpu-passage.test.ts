import { describe, expect, it, vi } from 'vitest';
import { H, W } from '../src/config';
import { LARGEUR, HAUTEUR, crayons, etiquetteEnTemps, momentVu } from '../src/gpu/passage/etiquette';
import { FENETRE, coinDeLaFenetre, coinsALEcran, maillage, matriceDeLaPose } from '../src/gpu/passage/forme';
import {
  GRAINS,
  GRAINS_DEVANT,
  NOMBRES_DU_CADRE,
  NOMBRES_PAR_GRAIN,
  cadreDuPassage,
  disquetteVisible,
  lumiereSurLaNeige,
  lumieresDuPassage,
  pasDeLaTraine,
  poseNette,
  traine,
} from '../src/gpu/passage/lumiere';
import { effetDuPassage } from '../src/gpu/passage/ouvrir';
import type { Halte } from '../src/jeu/progression';
import { CONTOUR, TAILLE, boiteALEcran, projeter } from '../src/passage/disquette3d';
import { etatDuTrace, traitsDeLEtiquette } from '../src/passage/etiquette';
import { DUREES, type EtatDuPassage, RITUEL, avancer, disquettePrete, etatDuPassage, placeDeLaMain, planDuPassage, poseDeLaDisquette, tempsEnCours } from '../src/passage/passage';
import { LECTEUR, RenduDuPassage } from '../src/passage/rendu';

const TOUT = (_h: Halte) => true;

/** Tous les états d'un passage, de l'apparition de la disquette au noir. `appui` : le pas du rituel où le joueur appuie. */
function rituel(appui: number = RITUEL.pret + 90): EtatDuPassage[] {
  const e = etatDuPassage(planDuPassage('route-3', 'etangs', { existe: TOUT }));
  const etats: EtatDuPassage[] = [];
  while (!e.fini) {
    if (disquetteVisible(e)) etats.push({ ...e });
    avancer(e, tempsEnCours(e).nom === 'disquette' && e.pas >= appui);
  }
  return [...etats, { ...e }];
}
const ETATS = rituel();

describe('la forme de la disquette pour la puce', () => {
  const { sommets, triangles } = maillage();
  const sommet = (i: number) => Array.from(sommets.subarray(i * 6, i * 6 + 6));

  it('remplit la même boîte que la disquette en polygones, sans en sortir', () => {
    const bornes = (k: number) => {
      const v = Array.from({ length: sommets.length / 6 }, (_, i) => sommets[i * 6 + k]);
      return [Math.min(...v), Math.max(...v)];
    };
    [TAILLE.w, TAILLE.h, TAILLE.t].forEach((max, k) => {
      expect(bornes(k)[0]).toBeCloseTo(0, 5);
      expect(bornes(k)[1]).toBeCloseTo(max, 5);
    });
    // Le coin coupé l'est toujours.
    for (let i = 0; i < sommets.length / 6; i++) expect(sommets[i * 6] - sommets[i * 6 + 1]).toBeLessThanOrEqual(CONTOUR[1][0] + 1e-4);
  });

  it('est fermée, et tous ses triangles regardent dehors', () => {
    const aretes = new Map<string, number>();
    for (let t = 0; t < triangles.length; t += 3) {
      const rangs = [triangles[t], triangles[t + 1], triangles[t + 2]];
      const [a, b, c] = rangs.map(sommet);
      const u = [0, 1, 2].map((k) => b[k] - a[k]);
      const v = [0, 1, 2].map((k) => c[k] - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const versLeBord = [0, 1, 2].reduce((s, k) => s + n[k] * (a[3 + k] + b[3 + k] + c[3 + k]), 0);
      expect(versLeBord).toBeGreaterThan(0);
      rangs.forEach((r, k) => aretes.set(`${r}-${rangs[(k + 1) % 3]}`, 1));
    }
    // Chaque arête sert à deux triangles, dans les deux sens : pas de trou dans la coque.
    for (const cle of aretes.keys()) expect(aretes.has(cle.split('-').reverse().join('-')), cle).toBe(true);
  });

  it('tombe exactement au même endroit que l’image peinte, à chaque pas', () => {
    for (const e of ETATS) {
      const pose = poseDeLaDisquette(e);
      const [ox, oy] = coinDeLaFenetre(pose);
      const m = matriceDeLaPose(pose, [ox, oy]);
      for (const [x, y] of CONTOUR)
        for (const z of [0, TAILLE.t]) {
          const [cx, cy, cz, cw] = [0, 1, 2, 3].map((l) => m[l] * x + m[4 + l] * y + m[8 + l] * z + m[12 + l]);
          const [ex, ey] = projeter(pose, x, y, z);
          expect(ox + ((cx / cw + 1) / 2) * FENETRE).toBeCloseTo(ex, 3);
          expect(oy + ((1 - cy / cw) / 2) * FENETRE).toBeCloseTo(ey, 3);
          expect(cz).toBeGreaterThan(0);
          expect(cz).toBeLessThan(cw);
        }
    }
  });

  it('tient toujours dans sa fenêtre, posée sur des pixels entiers', () => {
    for (const e of ETATS) {
      const pose = poseNette(e);
      const [ox, oy] = coinDeLaFenetre(pose);
      const b = boiteALEcran(pose);
      expect(Number.isInteger(ox) && Number.isInteger(oy)).toBe(true);
      expect(b.x0).toBeGreaterThan(ox + 1);
      expect(b.y0).toBeGreaterThan(oy + 1);
      expect(b.x1).toBeLessThan(ox + FENETRE - 1);
      expect(b.y1).toBeLessThan(oy + FENETRE - 1);
    }
  });

  it('ne s’arrondit qu’au pixel près, et seulement au-dessus du lecteur', () => {
    for (const e of ETATS) {
      const vraie = poseDeLaDisquette(e);
      const nette = poseNette(e);
      expect({ ...nette, y: 0 }).toEqual({ ...vraie, y: 0 });
      expect(Math.abs(nette.y - vraie.y)).toBeLessThanOrEqual(0.5);
      if (tempsEnCours(e).nom === 'disquette' && e.pas < RITUEL.auLecteur) expect(nette).toEqual(vraie);
    }
  });
});

describe('l’étiquette de la puce', () => {
  it('se trace au même rythme que celle d’aujourd’hui, pour chaque numéro', () => {
    for (const numero of [2, 3, 4, 7, 12]) {
      const traits = traitsDeLEtiquette(numero);
      const image = etiquetteEnTemps(traits);
      const rangs = crayons(traits);
      expect(rangs).toHaveLength(3);
      expect(image.length).toBe(LARGEUR * HAUTEUR * 4);
      const cranMax = RITUEL.finDuDessin - RITUEL.dessin;
      const vus = (part: number) => {
        let n = 0;
        for (let i = 0; i < image.length; i += 4) for (const c of [0, 2]) if (image[i + c] && image[i + c] <= momentVu(part)) n++;
        return n;
      };
      expect(vus(0)).toBe(0);
      let avant = 0;
      for (let k = 1; k <= cranMax; k++) {
        const n = vus(k / cranMax);
        // Rien ne s'efface ; et tant que le crayon est levé, rien ne s'ajoute.
        expect(n).toBeGreaterThanOrEqual(avant);
        const [a, b] = [etatDuTrace(traits, (k - 1) / cranMax), etatDuTrace(traits, k / cranMax)];
        if (a.leve && b.leve && a.traits.length === b.traits.length && k > 1) expect(n).toBe(avant);
        // La pointe du crayon posé vient de marquer le papier.
        if (!b.leve) {
          const gros = b.traits.at(-1)!.epaisseur === 2 ? 1 : 0.5;
          const x = Math.min(LARGEUR - 1, Math.floor((b.pointe[0] - 8 + gros) * 4));
          const y = Math.min(HAUTEUR - 1, Math.floor((b.pointe[1] - 26 + 0.5) * 4));
          const o = (y * LARGEUR + x) * 4 + (rangs.indexOf(b.couleur) === 2 ? 2 : 0);
          expect(image[o], `${numero} ${k}`).toBeGreaterThan(0);
          expect(image[o]).toBeLessThanOrEqual(momentVu(k / cranMax));
        }
        avant = n;
      }
      // Tout est là à la fin.
      expect(momentVu(1)).toBeGreaterThanOrEqual(255);
    }
  });
});

describe('les lumières du passage', () => {
  it('ne sautent jamais : elles montent et descendent en douceur, du dessin jusqu’au noir', () => {
    for (const appui of [RITUEL.pret, RITUEL.pret + 90, RITUEL.pret + 140]) {
      let avant = lumieresDuPassage(rituel(appui)[0]);
      for (const e of rituel(appui)) {
        const l = lumieresDuPassage(e);
        for (const nom of ['halo', 'fente', 'garde'] as const) {
          expect(l[nom]).toBeGreaterThanOrEqual(0);
          expect(l[nom]).toBeLessThanOrEqual(1);
          expect(Math.abs(l[nom] - avant[nom]), `${nom} ${tempsEnCours(e).nom} ${e.pas}`).toBeLessThan(0.3);
        }
        avant = l;
      }
      expect(avant.garde).toBe(0);
    }
  });

  it('la chaleur est à la disquette, puis passe dans la fente', () => {
    const a = (nom: string, pas: number) => lumieresDuPassage(ETATS.find((e) => tempsEnCours(e).nom === nom && e.pas === pas)!);
    // Elle tiédit pendant que l'enfant dessine.
    expect(a('disquette', RITUEL.finDuDessin).halo).toBeGreaterThan(a('disquette', 1).halo);
    expect(a('disquette', RITUEL.pret).halo).toBeGreaterThan(0.4);
    expect(a('insere', 30).halo).toBe(0);
    expect(a('insere', 24).fente).toBeGreaterThan(0.8);
    expect(a('insere', DUREES.insere - 1).fente).toBeGreaterThan(0.4);
  });

  it('la neige se dore autour de la disquette, puis au-dessus de la fente', () => {
    const attente = lumiereSurLaNeige(ETATS.find((e) => disquettePrete(e))!);
    expect(Math.abs(attente.x - 229)).toBeLessThan(2);
    expect(Math.abs(attente.y - 145)).toBeLessThan(3);
    const fin = lumiereSurLaNeige(ETATS.filter((e) => tempsEnCours(e).nom === 'insere').at(-1)!);
    expect(fin.y).toBeCloseTo(LECTEUR.fenteY - 6, 0);
    expect(fin.force).toBeGreaterThan(0.2);
  });

  it('la traîne naît sur le chemin de la disquette, toujours la même, et finit de tomber après l’appui', () => {
    const grains = traine();
    expect(grains).toEqual(traine());
    for (let i = 0; i < GRAINS; i++) {
      const [x, y, pas, hasard, , , vie, genre] = grains.subarray(i * NOMBRES_PAR_GRAIN, (i + 1) * NOMBRES_PAR_GRAIN);
      expect(vie).toBeGreaterThan(30);
      expect(hasard).toBeGreaterThanOrEqual(0);
      if (genre === 2) {
        expect(pas).toBeGreaterThanOrEqual(RITUEL.auLecteur);
        continue;
      }
      expect(pas).toBeGreaterThanOrEqual(RITUEL.envol);
      expect(pas).toBeLessThan(RITUEL.auLecteur);
      // Ceux qui passent devant elle sont éteints quand elle s'arrête : rien sur l'étiquette pendant qu'elle attend.
      if (i >= GRAINS - GRAINS_DEVANT) expect(pas + vie).toBeLessThan(RITUEL.pret + 25);
      const b = boiteALEcran(poseDeLaDisquette({ ...ETATS[0], pas: Math.round(pas) }));
      expect(x).toBeGreaterThan(b.x0 - 12);
      expect(x).toBeLessThan(b.x1 + 12);
      expect(y).toBeGreaterThan(b.y0 - 8);
      expect(y).toBeLessThan(b.y1 + 8);
    }
    // Le temps de la poussière ne recule jamais.
    let avant = -1;
    let appui = 0;
    for (const e of ETATS.filter((x) => !x.fini)) {
      if (tempsEnCours(e).nom === 'disquette') appui = e.pas;
      const t = pasDeLaTraine(e, appui);
      expect(t).toBeGreaterThanOrEqual(avant);
      avant = t;
    }
  });

  it('le cadre ne porte que des nombres, sur la même mémoire, et coupe la disquette à la fente', () => {
    const cadre = new Float32Array(NOMBRES_DU_CADRE);
    for (const e of ETATS) {
      expect(cadreDuPassage(e, RITUEL.pret, cadre)).toBe(cadre);
      expect(cadre.every(Number.isFinite)).toBe(true);
      const dedans = tempsEnCours(e).nom !== 'disquette';
      expect(cadre[34]).toBe(dedans ? LECTEUR.fenteY + 2 : 1000);
      expect(cadre[39]).toBeLessThanOrEqual(LECTEUR.fenteY + 2);
      // L'ombre de la main n'est là qu'avec elle.
      if (!placeDeLaMain(e)) expect(cadre[46]).toBe(0);
    }
    expect(coinsALEcran(poseNette(ETATS[0]))).toHaveLength(8);
  });
});

describe('ce qui reste à l’image peinte', () => {
  const rendu = new RenduDuPassage();
  const image = (e: EtatDuPassage, puce: boolean) => {
    const d = new Uint8Array(W * H * 4);
    rendu.dessiner(e, d, 'X', puce ? lumiereSurLaNeige(e) : null);
    return d;
  };
  const a = (d: Uint8Array, x: number, y: number) => Array.from(d.subarray((y * W + x) * 4, (y * W + x) * 4 + 3));

  it('sans la puce, la disquette et la main ; avec elle, la nuit à leur place, et le reste pareil', () => {
    const e = ETATS.find((x) => x.pas === RITUEL.dessin + 60)!;
    const main = placeDeLaMain(e)!;
    const [peinte, dessous] = [image(e, false), image(e, true)];
    expect(a(peinte, main.x - 60, main.y - 10)[0]).toBeGreaterThan(100);
    expect(a(dessous, main.x - 60, main.y - 10)[0]).toBeLessThan(40);
    // Le lecteur ne change pas d'un pixel.
    for (let y = LECTEUR.y; y < LECTEUR.y + LECTEUR.h; y++) for (let x = LECTEUR.x + 5; x < LECTEUR.x + LECTEUR.w - 5; x++) expect(a(dessous, x, y)).toEqual(a(peinte, x, y));
  });

  it('dore les flocons près de la disquette, et eux seuls', () => {
    const e = ETATS.find((x) => x.pas === RITUEL.pret + 20)!;
    const [peinte, dessous] = [image(e, false), image(e, true)];
    const eclat = lumiereSurLaNeige(e);
    let dores = 0;
    for (let y = 0; y < LECTEUR.y; y++)
      for (let x = 0; x < W; x++) {
        const loin = Math.hypot(x - eclat.x, y - eclat.y);
        const [r, , b] = a(dessous, x, y);
        if (loin > 106) expect(a(dessous, x, y)).toEqual(a(peinte, x, y));
        else if (loin > 60 && r > 125 && r > a(peinte, x, y)[0] && b < 255) dores++;
      }
    expect(dores).toBeGreaterThan(3);
  });

  it('la main seule tient entière dans son image, sur du vide', () => {
    const d = new Uint8Array(W * H * 4);
    rendu.dessinerLaMain(d, '#3a386e');
    let poses = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const alpha = d[(y * W + x) * 4 + 3];
        if (alpha) poses++;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) expect(alpha).toBe(0);
      }
    expect(poses).toBeGreaterThan(4000);
  });
});

describe('l’ouverture de l’effet', () => {
  it('rend null sans WebGPU : la disquette en polygones reste', async () => {
    vi.stubGlobal('navigator', {});
    expect(await effetDuPassage()).toBeNull();
    vi.unstubAllGlobals();
  });
});
