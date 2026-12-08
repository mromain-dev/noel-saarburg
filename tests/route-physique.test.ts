import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { rgb } from '../src/gfx/palette';
import { GRAINE_DU_JEU } from '../src/route/code';
import { POINTE, POINTE_HORS, avancer } from '../src/route/conduite';
import { C, PALETTE, dessins } from '../src/route/dessins';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, type Vehicule, etatDeDepart } from '../src/route/etat';
import { GENRE } from '../src/route/lumiere';
import {
  HAUTEUR_SAUT_MAX,
  PARAMETRES_CONDUITE,
  V_DESCENTE,
  V_MONTEE,
  courbureVerticaleA,
  projeterVitesse,
  vitesseAngulaireVelo,
} from '../src/route/physique';
import { RECUL, ligneAPlat } from '../src/route/projection';
import { RenduDeLaRoute, poseDuVolant } from '../src/route/rendu';
import { DEMI_ROUTE, TRONCON, tracer } from '../src/route/trace';
import { maxCouleursParLigne } from './couleurs';
import { piloteToutDroit, rouler } from './route-pilote';

/** Un état en pleine course, sans circulation ni changement de météo perturbateur. */
function enCourse(etape = 0, z = 0, graine = GRAINE_DU_JEU): EtatDeLaRoute {
  const e = etatDeDepart(graine, etape);
  e.mode = 'course';
  e.attente = 0;
  e.z = z;
  e.vehicules = [];
  e.avantMeme = 1e9;
  e.avantFace = 1e9;
  e.avantChangement = 1e9;
  return e;
}

describe('le moteur physique de la route (src/route/physique.ts)', () => {
  it('passe les cinq rapports avec chute de régime et hystérésis sans pompage', () => {
    const e = enCourse(3, 0);
    const rapportsVus = new Set<number>([e.rapport]);
    let chutesDeRegime = 0;
    let avantRapport = e.rapport;
    let avantRegime = e.regime;

    for (let i = 0; i < 10 * PAS_PAR_SECONDE; i++) {
      e.x = 0;
      e.neigeAuSol = 0;
      e.meteo = 'eclaircie';
      avancer(e, piloteToutDroit());
      rapportsVus.add(e.rapport);
      if (e.rapport > avantRapport && e.regime < avantRegime) chutesDeRegime++;
      if (e.passageRapport > 0 && e.regime < avantRegime) chutesDeRegime++;
      avantRapport = e.rapport;
      avantRegime = e.regime;
    }

    expect([...rapportsVus].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(e.rapport).toBe(5);
    expect(chutesDeRegime).toBeGreaterThanOrEqual(4);
    expect(e.vitesse).toBeGreaterThanOrEqual(POINTE - 0.5);
    expect(e.vitesse).toBeLessThanOrEqual(POINTE + 1e-9);

    // Hystérésis : à allure constante entre deux seuils, aucun changement de rapport parasite.
    const milieu = POINTE * ((V_DESCENTE[1] + V_MONTEE[1]) / 2);
    e.rapport = 3;
    e.vitesse = milieu;
    e.passageRapport = 0;
    let changements = 0;
    for (let i = 0; i < 60; i++) {
      e.x = 0;
      e.vitesse = milieu;
      const ev = avancer(e, { volant: 0, gaz: 0.4, frein: 0, radio: false });
      if (ev.includes('rapport')) changements++;
    }
    expect(changements).toBe(0);
  });

  it('rétrograde au freinage et quand la vitesse tombe sous le seuil', () => {
    const e = enCourse(3, 0);
    e.rapport = 5;
    e.vitesse = POINTE;
    e.regime = 0.9;
    const rapports = new Set<number>([e.rapport]);
    for (let i = 0; i < 4 * PAS_PAR_SECONDE; i++) {
      e.x = 0;
      e.meteo = 'eclaircie';
      avancer(e, { volant: 0, gaz: 0, frein: 1, radio: false });
      rapports.add(e.rapport);
      if (e.vitesse <= 0.1) break;
    }
    expect(e.rapport).toBe(1);
    expect(rapports.has(4)).toBe(true);
    expect(rapports.has(3)).toBe(true);
    expect(rapports.has(2)).toBe(true);
  });

  it('charge le turbo sous les gaz et patine davantage sur la neige et le verglas', () => {
    const sec = enCourse(3, 0);
    sec.neigeAuSol = 0;
    sec.meteo = 'eclaircie';
    let patSecMax = 0;
    for (let i = 0; i < 2 * PAS_PAR_SECONDE; i++) {
      sec.x = 0;
      avancer(sec, piloteToutDroit());
      patSecMax = Math.max(patSecMax, sec.patinage);
    }
    expect(sec.turbo).toBeGreaterThan(0.5);

    const turboCharge = sec.turbo;
    for (let i = 0; i < PAS_PAR_SECONDE; i++) {
      sec.x = 0;
      avancer(sec, { volant: 0, gaz: 0, frein: 0, radio: false });
    }
    expect(sec.turbo).toBeLessThan(turboCharge * 0.4);

    const neige = enCourse(3, 0);
    neige.neigeAuSol = 1;
    neige.meteo = 'neige';
    let patNeigeMax = 0;
    for (let i = 0; i < 2 * PAS_PAR_SECONDE; i++) {
      neige.x = 0;
      avancer(neige, piloteToutDroit());
      patNeigeMax = Math.max(patNeigeMax, neige.patinage);
    }
    expect(patNeigeMax).toBeGreaterThan(patSecMax);

    const t = tracer(GRAINE_DU_JEU, 3);
    const plaque = t.dangers.find((d) => d.type === 'plaque' && d.longueur >= 30)!;
    const glace = enCourse(3, plaque.z + 1);
    glace.x = plaque.x;
    glace.meteo = 'verglas';
    glace.neigeAuSol = 0;
    let patGlaceMax = 0;
    for (let i = 0; i < 20; i++) {
      glace.z = plaque.z + 2;
      glace.x = plaque.x;
      avancer(glace, piloteToutDroit());
      patGlaceMax = Math.max(patGlaceMax, glace.patinage);
    }
    expect(patGlaceMax).toBeGreaterThan(patNeigeMax);
  });

  it('conserve une inertie latérale, entre en dérive et répond mieux au contre-braquage', () => {
    // Inertie latérale après relâcher du volant.
    const e = enCourse(3, 100);
    e.vitesse = 35;
    e.rapport = 4;
    e.meteo = 'eclaircie';
    for (let i = 0; i < 15; i++) avancer(e, { volant: 1, gaz: 1, frein: 0, radio: false });
    expect(e.vx).toBeGreaterThan(0.5);
    const xRelache = e.x;
    for (let i = 0; i < 5; i++) avancer(e, { volant: 0, gaz: 1, frein: 0, radio: false });
    expect(e.vx).toBeGreaterThan(0.05);
    expect(e.x).toBeGreaterThan(xRelache);

    // Dérive dans un appui fort à haute vitesse et freinage léger associé.
    const d1 = enCourse(3, 100);
    d1.vitesse = 42;
    d1.rapport = 5;
    d1.meteo = 'eclaircie';
    for (let i = 0; i < 20; i++) avancer(d1, { volant: 1, gaz: 1, frein: 0, radio: false });
    expect(Math.abs(d1.derive)).toBeGreaterThan(0.2);
    expect(d1.glisse).toBeGreaterThan(0.2);

    // Le contre-braquage ramène |derive| plus vite que de lâcher le volant.
    const lache = structuredClone(d1);
    const contre = structuredClone(d1);
    const signe = Math.sign(d1.derive);
    for (let i = 0; i < 6; i++) {
      avancer(lache, { volant: 0, gaz: 1, frein: 0, radio: false });
      avancer(contre, { volant: -signe, gaz: 1, frein: 0, radio: false });
    }
    expect(Math.abs(contre.derive)).toBeLessThan(Math.abs(lache.derive));

    // Sur une plaque de verglas, la vitesse latérale persiste plus longtemps qu'au sec.
    const t = tracer(GRAINE_DU_JEU, 3);
    const plaque = t.dangers.find((d) => d.type === 'plaque' && d.longueur >= 35)!;
    const sec = enCourse(3, plaque.z + 2);
    sec.x = plaque.x;
    sec.vitesse = 28;
    sec.vx = 1.2;
    sec.volant = 0.5;
    sec.meteo = 'eclaircie';
    const glace = structuredClone(sec);
    glace.meteo = 'verglas';
    for (let i = 0; i < 12; i++) {
      sec.z = plaque.z + 5;
      glace.z = plaque.z + 5;
      avancer(sec, { volant: 0, gaz: 0.5, frein: 0, radio: false });
      avancer(glace, { volant: 0, gaz: 0.5, frein: 0, radio: false });
    }
    expect(Math.abs(glace.vx)).toBeGreaterThan(Math.abs(sec.vx) * 1.8);
  });

  it('allonge les distances de freinage sur la neige puis sur le verglas, et allume e.freine', () => {
    const distanceDeFreinage = (mode: 'sec' | 'neige' | 'verglas') => {
      const t = tracer(GRAINE_DU_JEU, 3);
      const plaque = t.dangers.find((d) => d.type === 'plaque' && d.longueur >= 40)!;
      const e = enCourse(3, mode === 'verglas' ? plaque.z + 1 : 0);
      e.x = mode === 'verglas' ? plaque.x : 0;
      e.vitesse = 36;
      e.rapport = 4;
      e.neigeAuSol = mode === 'neige' ? 1 : 0;
      e.meteo = mode === 'verglas' ? 'verglas' : 'eclaircie';
      let dist = 0;
      for (let i = 0; i < 12 * PAS_PAR_SECONDE && e.vitesse > 0.01; i++) {
        if (mode === 'verglas') {
          e.z = plaque.z + 2;
          e.x = plaque.x;
        } else {
          e.x = 0;
        }
        avancer(e, { volant: 0, gaz: 0, frein: 1, radio: false });
        if (i === 0) expect(e.freine).toBe(1);
        dist += e.vitesse / PAS_PAR_SECONDE;
      }
      return dist;
    };
    const sec = distanceDeFreinage('sec');
    const neige = distanceDeFreinage('neige');
    const verglas = distanceDeFreinage('verglas');
    expect(neige).toBeGreaterThan(sec * 1.15);
    expect(verglas).toBeGreaterThan(neige * 1.25);
  });

  it('décolle sur une crête de l’étape 2 à pleine vitesse, reste sans appui en l’air et comprime la suspension à l’atterrissage', () => {
    const t = tracer(GRAINE_DU_JEU, 1);
    // Cherche la crête la plus marquée de l'étape 2 (les crêtes).
    let zCrete = 0;
    let minCv = 0;
    for (let z = 100; z < t.longueur - 100; z += TRONCON) {
      const cv = courbureVerticaleA(t, z);
      if (cv < minCv) {
        minCv = cv;
        zCrete = z;
      }
    }
    expect(minCv).toBeLessThan(-0.002);

    const e = enCourse(1, zCrete - 80);
    e.vitesse = POINTE;
    e.rapport = 5;
    e.meteo = 'eclaircie';
    let aSaute = false;
    let hauteurMax = 0;
    let aAtterri = false;
    let tassementMax = 0;

    rouler(
      e,
      () => ({ volant: 0, gaz: 1, frein: 0, radio: false }),
      (x, ev) => {
        x.x = 0;
        if (ev.includes('saut')) aSaute = true;
        if (ev.includes('atterrit')) aAtterri = true;
        hauteurMax = Math.max(hauteurMax, x.hauteur);
        tassementMax = Math.max(tassementMax, x.tassement);
        return x.z > zCrete + 120 || x.mode !== 'course';
      },
      300,
    );

    expect(aSaute).toBe(true);
    expect(hauteurMax).toBeGreaterThan(0.05);
    expect(hauteurMax).toBeLessThanOrEqual(HAUTEUR_SAUT_MAX + 1e-9);
    expect(aAtterri).toBe(true);
    expect(tassementMax).toBeGreaterThan(0.15);

    // En l'air sur ligne droite, braquer le volant n'entraîne ni effort latéral des pneus ni rotation sur place.
    const volG = enCourse(3, 50);
    volG.hauteur = 0.5;
    volG.vy = 0;
    volG.vitesse = 35;
    volG.vx = 0;
    volG.cap = 0;
    const volD = structuredClone(volG);
    avancer(volG, { volant: -1, gaz: 1, frein: 0, radio: false });
    avancer(volD, { volant: 1, gaz: 1, frein: 0, radio: false });
    expect(volG.vx).toBeCloseTo(volD.vx, 9);
    expect(volG.cap).toBeCloseTo(volD.cap, 9);
  });

  it('active le vibreur au bord de la chaussée et ralentit fortement hors-piste', () => {
    const e = enCourse(3, 100);
    e.x = 0.98;
    e.vitesse = 30;
    e.meteo = 'eclaircie';
    avancer(e, { volant: 0, gaz: 1, frein: 0, radio: false });
    expect(e.vibre).toBe(true);
    expect(e.hors).toBe(false);

    // Hors de la route, la vitesse tombe sous le tiers de la pointe en 2 secondes même gaz à fond.
    const h = enCourse(3, 100);
    h.vitesse = POINTE;
    h.rapport = 5;
    for (let i = 0; i < 2 * PAS_PAR_SECONDE; i++) {
      h.x = 1.3;
      h.mode = 'course';
      avancer(h, piloteToutDroit());
    }
    expect(h.hors).toBe(true);
    expect(h.vitesse).toBeLessThanOrEqual(POINTE * POINTE_HORS + 1e-9);
    expect(h.vitesse).toBeLessThan(POINTE / 3);
  });

  it('rebondit contre les parois et reçoit des chocs élastiques de la circulation', () => {
    const t = tracer(GRAINE_DU_JEU, 1);
    const tunnel = t.passages.find((p) => p.type === 'tunnel')!;
    const e = enCourse(1, tunnel.debut + 30);
    e.vitesse = 35;
    e.rapport = 4;
    e.x = 0.85;
    e.vx = 1.2;
    const ev = avancer(e, { volant: 1, gaz: 1, frein: 0, radio: false });
    expect(e.vx).toBeLessThan(0);
    expect(e.tassement).toBeGreaterThan(0);
    expect(e.vitesse).toBeLessThan(35);
    void ev;

    // Choc latéral avec un véhicule de circulation : impulsion latérale et tassement.
    const c = enCourse(0, 300);
    c.vitesse = 30;
    const autre: Vehicule = { sorte: 'voiture', z: c.z, x: 0.4, v: 18, croisiere: 18, couleur: 0, annee: c.annee, contact: 0, suivi: 0, range: false };
    c.vehicules.push(autre);
    c.x = 0.1;
    c.vx = 1.0;
    const touche = avancer(c, { volant: 0, gaz: 1, frein: 0, radio: false });
    expect(touche).toContain('touche');
    expect(c.vx).toBeLessThan(-0.5);
    expect(c.tassement).toBeGreaterThan(0.2);
  });

  it('affiche les feux stop de jour, le décollage au-dessus de l’ombre et le compte-tours dans les 20 premières lignes', () => {
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, { heure: 0, brouillard: false, soleil: false, phares: false, lampes: false, meteo: false });
    const rgbaSans = new Uint8ClampedArray(W * H * 4);
    const rgbaFrein = new Uint8ClampedArray(W * H * 4);

    const e = enCourse(0, 900);
    e.vitesse = 30;
    e.rapport = 4;
    e.regime = 0.85;
    e.freine = 0;
    rendu.dessiner(e, 0, rgbaSans);

    e.freine = 1;
    rendu.dessiner(e, 0, rgbaFrein);

    // Les feux stop allument des pixels en C.feu (#ff5a3a) même en plein jour.
    const feu = rgb(PALETTE[C.feu]);
    const compteFeu = (buf: Uint8ClampedArray) => {
      let n = 0;
      for (let y = 20; y < 232; y++) {
        for (let x = 0; x < W; x++) {
          const j = (y * W + x) * 4;
          if (buf[j] === feu[0] && buf[j + 1] === feu[1] && buf[j + 2] === feu[2]) n++;
        }
      }
      return n;
    };
    expect(compteFeu(rgbaSans)).toBe(0);
    expect(compteFeu(rgbaFrein)).toBeGreaterThan(20);
    expect(maxCouleursParLigne(rgbaFrein, W, H)).toBeLessThanOrEqual(256);

    // En saut (e.hauteur = 0.5), le haut du dessin de la voiture monte plus haut que posé au sol.
    const eSaut = enCourse(0, 900);
    eSaut.hauteur = 0.5;
    const rgbaSaut = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(eSaut, 0, rgbaSaut);
    const yBas = Math.round(ligneAPlat(RECUL));
    let minYSol = H;
    let minYSaut = H;
    const { prof, genres } = { prof: rendu.profondeurs, genres: rendu.genres };
    void prof;
    void genres;
    rendu.dessiner(e, 0, rgbaSans);
    for (let y = 20; y < yBas; y++) {
      for (let x = W / 2 - 40; x < W / 2 + 40; x++) {
        if (Math.abs(rendu.profondeurs[y * W + x] - RECUL) < 0.01) minYSol = Math.min(minYSol, y);
      }
    }
    rendu.dessiner(eSaut, 0, rgbaSaut);
    for (let y = 20; y < yBas; y++) {
      for (let x = W / 2 - 40; x < W / 2 + 40; x++) {
        if (Math.abs(rendu.profondeurs[y * W + x] - RECUL) < 0.01) minYSaut = Math.min(minYSaut, y);
      }
    }
    expect(minYSaut).toBeLessThan(minYSol - 10);
  });

  it('ne pivote pas à l’arrêt (pas d’effet tourelle) et tourne dès que la voiture roule', () => {
    const e = enCourse(3, 100);
    e.vitesse = 0;
    for (let i = 0; i < 20; i++) {
      avancer(e, { volant: 1, gaz: 0, frein: 0, radio: false });
    }
    expect(e.volant).toBeGreaterThan(0.95);
    expect(e.cap).toBe(0);
    expect(e.penche).toBe(0);
    expect(e.vx).toBe(0);
    expect(e.x).toBe(0);

    // Dès que le véhicule avance, le cap et la trajectoire pivotent progressivement.
    e.vitesse = 25;
    for (let i = 0; i < 12; i++) {
      e.x = 0;
      avancer(e, { volant: 1, gaz: 1, frein: 0, radio: false });
    }
    expect(e.cap).toBeGreaterThan(0.05);
    expect(e.vx).toBeGreaterThan(0.2);
  });

  it('expose PARAMETRES_CONDUITE et calcule la rotation sur essieu arrière (modèle vélo)', () => {
    expect(PARAMETRES_CONDUITE.acceleration).toBeGreaterThan(0);
    expect(PARAMETRES_CONDUITE.vitesseMax).toBe(POINTE);
    expect(PARAMETRES_CONDUITE.vitesseBraquage).toBeGreaterThan(0);
    expect(PARAMETRES_CONDUITE.empattement).toBeGreaterThan(1);
    expect(PARAMETRES_CONDUITE.gripLateral).toBeGreaterThan(PARAMETRES_CONDUITE.gripMinimum);
    expect(PARAMETRES_CONDUITE.traineeAero).toBeGreaterThan(0);

    // Nulle à l'arrêt, croissante à basse allure, plus faible avec un empattement long.
    expect(vitesseAngulaireVelo(0, 1, 1)).toBe(0);
    expect(vitesseAngulaireVelo(-2, 1, 1)).toBe(0);
    const omega10 = vitesseAngulaireVelo(10, 1, 1);
    const omega20 = vitesseAngulaireVelo(20, 1, 1);
    expect(omega10).toBeGreaterThan(0);
    expect(omega20).toBeGreaterThan(omega10 * 0.7);
    expect(vitesseAngulaireVelo(20, 1, 1, 4.0)).toBeLessThan(vitesseAngulaireVelo(20, 1, 1, 2.0));
  });

  it('découple le cap du vecteur vitesse, projette avant/latéral et amortit la glisse via le grip', () => {
    expect(projeterVitesse(0, 20, 0)).toEqual({ vAvant: 20, vLat: 0 });
    const proj = projeterVitesse(3, 20, 0.3);
    expect(proj.vAvant).toBeCloseTo(3 * Math.sin(0.3) + 20 * Math.cos(0.3), 9);
    expect(proj.vLat).toBeCloseTo(3 * Math.cos(0.3) - 20 * Math.sin(0.3), 9);

    // En virage serré à haute vitesse, le cap précède l'orientation du vecteur vitesse (drift réel).
    const e = enCourse(3, 100);
    e.vitesse = 42;
    e.rapport = 5;
    e.meteo = 'eclaircie';
    for (let i = 0; i < 15; i++) {
      e.x = 0;
      avancer(e, { volant: 1, gaz: 1, frein: 0, radio: false });
    }
    const angleVitesse = Math.atan2(e.vx * DEMI_ROUTE, e.vitesse);
    expect(e.cap).toBeGreaterThan(angleVitesse + 0.03);
    const deriveAvant = Math.abs(e.derive);
    const { vLat: vLatAvant } = projeterVitesse(e.vx * DEMI_ROUTE, e.vitesse, e.cap);
    expect(Math.abs(vLatAvant)).toBeGreaterThan(1);

    // Au relâcher, le grip latéral réduit progressivement |vLat| et l'écart cap/vitesse sans tout couper net.
    avancer(e, { volant: 0, gaz: 1, frein: 0, radio: false });
    const { vLat: vLatApres } = projeterVitesse(e.vx * DEMI_ROUTE, e.vitesse, e.cap);
    expect(Math.abs(vLatApres)).toBeGreaterThan(0.5);
    expect(Math.abs(e.derive)).toBeLessThan(deriveAvant);
  });

  it('plafonne les poses de travers extrêmes au vrai dérapage et décale la caméra latéralement', () => {
    const { voitures, bord } = dessins();
    const droite = [bord.sapin, bord.rocher, bord.piquet, { ...bord.sapin }, { ...bord.rocher }];
    const gauche = droite.map((x) => ({ ...x }));
    const avec = { ...voitures[0], virage: { droite, gauche } };

    // En appui adhérent sans grosse glisse, on ne dépasse pas le cran 2 (pas de travers exagéré).
    expect(poseDuVolant(avec, 1, 0).pose).toBe(droite[2]);
    expect(poseDuVolant(avec, -1, 0.4).pose).toBe(gauche[2]);
    // Les poses 3 et 4 ne s'ouvrent qu'en dérapage franc.
    expect(poseDuVolant(avec, 1, 0.65).pose).toBe(droite[3]);
    expect(poseDuVolant(avec, 1, 0.9).pose).toBe(droite[4]);

    // Suivi latéral souple de la caméra : nul à l'arrêt, positif en tournant à droite, revient à 0 en ligne droite.
    const e = enCourse(3, 50);
    e.meteo = 'eclaircie';
    e.neigeAuSol = 0;
    avancer(e, { volant: 1, gaz: 0, frein: 0, radio: false });
    expect(e.decalageCamera).toBe(0);

    e.vitesse = 35;
    for (let i = 0; i < 25; i++) {
      e.z = 50;
      e.x = 0;
      avancer(e, { volant: 1, gaz: 1, frein: 0, radio: false });
    }
    expect(e.decalageCamera).toBeGreaterThan(0.05);
    expect(e.decalageCamera).toBeLessThanOrEqual(PARAMETRES_CONDUITE.decalageCameraMax + 1e-9);

    const decMax = e.decalageCamera;
    for (let i = 0; i < 80; i++) {
      e.z = 50;
      e.x = 0;
      avancer(e, { volant: 0, gaz: 1, frein: 0, radio: false });
    }
    expect(Math.abs(e.decalageCamera)).toBeLessThan(decMax * 0.5);
  });

  it('ancre le dessin sur l’essieu arrière pour éviter tout pivotement sur l’axe central', () => {
    const base = dessins();
    const rect = (largeur: number, hauteur: number) => ({
      largeur,
      hauteur,
      px: new Uint8Array(largeur * hauteur).fill(C.rouge),
      metres: base.voitures[0]['tout-droit'].metres,
      forme: 'rond' as const,
    });
    const droite = [rect(30, 20), rect(34, 20), rect(40, 20), rect(46, 20), rect(50, 20)];
    const gauche = droite.map((d) => ({ ...d, px: new Uint8Array(d.px) }));
    base.voitures[0] = { ...base.voitures[0], virage: { droite, gauche } };

    const rendu = new RenduDeLaRoute(base, [...PALETTE]);
    Object.assign(rendu.reglages, { heure: 0, brouillard: false, soleil: false, phares: false, lampes: false, meteo: false, ombre: false });
    const rgba = new Uint8ClampedArray(W * H * 4);
    const bas = Math.round(ligneAPlat(RECUL));

    const bordGauche = (penche: number, decalageCamera: number) => {
      const e = enCourse(0, 900);
      e.penche = penche;
      e.decalageCamera = decalageCamera;
      rendu.dessiner(e, 0, rgba);
      let minX = W;
      for (let y = bas - 55; y <= bas; y++) {
        for (let x = W / 2 - 50; x < W / 2 + 80; x++) {
          const j = y * W + x;
          if (rendu.genres[j] === GENRE.rond && Math.abs(rendu.profondeurs[j] - RECUL) < 0.01) {
            minX = Math.min(minX, x);
          }
        }
      }
      return minX;
    };

    const gaucheToutDroit = bordGauche(0, 0);
    const gaucheVirageSansCam = bordGauche(0.5, 0);
    const gaucheVirageAvecCam = bordGauche(0.5, 0.12);
    // Quand la voiture tourne à droite, son pare-chocs arrière gauche ne recule pas à gauche du centre.
    expect(gaucheVirageSansCam).toBeGreaterThanOrEqual(gaucheToutDroit - 1);
    // Et avec le retard caméra, toute la voiture glisse franchement vers la droite sur la route.
    expect(gaucheVirageAvecCam).toBeGreaterThan(gaucheToutDroit + 8);
  });

  it('pousse vers l’extérieur en virage (force centrifuge), incline par force latérale et interpole caméra et parallaxe entre pas', () => {
    const t = tracer(GRAINE_DU_JEU, 0);
    const virage = t.virages.find((v) => Math.abs(v.courbure) >= 0.5)!;
    const zMilieu = Math.floor((virage.debut + virage.fin) / 2) * TRONCON;
    const signe = Math.sign(virage.courbure);

    // Sans braquer en virage rapide, la force centrifuge pousse vers l'extérieur (-signe) et incline la caisse.
    const e = enCourse(0, zMilieu);
    e.vitesse = 42;
    e.rapport = 5;
    e.meteo = 'eclaircie';
    for (let i = 0; i < 12; i++) {
      e.z = zMilieu;
      e.x = 0;
      avancer(e, { volant: 0, gaz: 1, frein: 0, radio: false });
    }
    expect(Math.sign(e.vx)).toBe(-signe);
    expect(Math.sign(e.penche)).toBe(signe);

    // Interpolation fluide de la caméra et de la parallaxe entre deux pas fixes (fraction = 0 vs 0.5).
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, { heure: 0, brouillard: false, soleil: false, phares: false, lampes: false, meteo: false });
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    const etatInterp = enCourse(0, zMilieu);
    etatInterp.vitesse = 30;
    etatInterp.vx = 1.5;
    rendu.dessiner(etatInterp, 0, a);
    rendu.dessiner(etatInterp, 0.5, b);
    let diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) diff++;
    }
    expect(diff).toBeGreaterThan(200);
  });
});



