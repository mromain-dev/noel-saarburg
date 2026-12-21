import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { GRAINE_DU_JEU } from '../src/route/code';
import { traceEnCours } from '../src/route/conduite';
import { type EtatDeLaRoute, etatDeDepart } from '../src/route/etat';
import { GENRE } from '../src/route/lumiere';
import { HORIZON, RouteProjetee, VUE_H, cameraDerriere, ligneAPlat, taille } from '../src/route/projection';
import { RenduDeLaRoute } from '../src/route/rendu';
import { ETAPES, TRONCON, tracer } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';

function etat(etape: number, z: number, x = 0): EtatDeLaRoute {
  const e = etatDeDepart(GRAINE_DU_JEU, etape);
  e.mode = 'course';
  e.z = z;
  e.x = x;
  e.vitesse = 30;
  return e;
}

describe('la projection (src/route/projection.ts)', () => {
  it('met plus haut et plus étroit ce qui est plus loin, jamais au-dessus de l’horizon à plat', () => {
    expect(ligneAPlat(10)).toBeGreaterThan(ligneAPlat(20));
    expect(ligneAPlat(1e6)).toBeGreaterThan(HORIZON);
    expect(ligneAPlat(1e6)).toBeLessThan(HORIZON + 0.01);
    expect(taille(4, 10)).toBeGreaterThan(taille(4, 20));
    // Sur une route droite et à plat, chaque bord de tronçon est plus haut et plus étroit que le précédent.
    const t = tracer(GRAINE_DU_JEU, 3);
    const v = t.virages[0];
    const z = Math.max(0, (v.debut - 60) * TRONCON);
    const r = new RouteProjetee();
    r.projeter(t, cameraDerriere(t, z, 0));
    for (let k = 1; k < 30; k++) {
      expect(r.demi[k]).toBeLessThan(r.demi[k - 1]);
      expect(r.d[k]).toBeGreaterThan(r.d[k - 1]);
    }
  });

  it('décale la route dans le sens du virage', () => {
    const t = tracer(GRAINE_DU_JEU, 0);
    const v = t.virages.find((x) => Math.abs(x.courbure) > 0.5) ?? t.virages[0];
    const r = new RouteProjetee();
    r.projeter(t, cameraDerriere(t, (v.debut + 15) * TRONCON, 0));
    expect(Math.sign(r.x[60] - W / 2)).toBe(Math.sign(v.courbure));
  });
});

describe('l’image de la route (src/route/rendu.ts)', () => {
  it('remplit tout l’écran, sans dépasser 256 couleurs par ligne, sur vingt points de la course', { timeout: LONG }, () => {
    // Le pixel art se compte sans les effets (la lumière calculée n'a pas de limite de couleurs, CLAUDE.md).
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, { soleil: false, phares: false, lampes: false });
    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let k = 0; k < 20; k++) {
      const etape = k % ETAPES.length;
      const t = tracer(GRAINE_DU_JEU, etape);
      const e = etat(etape, ((k * 0.37) % 1) * (t.longueur - 10), ((k % 3) - 1) * 0.5);
      rgba.fill(0);
      rendu.dessiner(e, 0, rgba);
      for (let i = 3; i < rgba.length; i += 4) expect(rgba[i]).toBe(255);
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    }
  });

  it('cache derrière une côte ce qui est au-delà', () => {
    // Une crête : la route qui monte puis redescend ; les tronçons d'après la crête sont plus bas à l'écran que la crête.
    const t = tracer(GRAINE_DU_JEU, 1);
    const cote = t.cotes.find((c) => c.hauteur > 8);
    expect(cote).toBeDefined();
    if (!cote) return;
    const r = new RouteProjetee();
    r.projeter(t, cameraDerriere(t, (cote.debut - 10) * TRONCON, 0));
    const milieu = Math.round((cote.debut + cote.fin) / 2) - r.troncon[0];
    let cache = false;
    for (let k = milieu + 1; k < r.combien; k++) if (r.y[k] > r.y[milieu]) cache = true;
    expect(cache).toBe(true);
  });

  it('montre la voiture de Peter au milieu, en bas, toujours au même endroit', () => {
    const rendu = new RenduDeLaRoute();
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(etat(0, 300), 0, a);
    rendu.dessiner(etat(0, 900), 0, b);
    // La plaque, au milieu de la voiture : la même à deux endroits de la course.
    const y = Math.round(ligneAPlat(4.2)) - 10;
    const i = (y * W + W / 2) * 4;
    expect([...a.slice(i, i + 4)]).toEqual([...b.slice(i, i + 4)]);
    expect(VUE_H).toBeLessThan(H);
  });

  it('pose la voiture sur son ombre : la route est plus sombre juste sous les roues qu’à côté', () => {
    const rendu = new RenduDeLaRoute();
    const rgba = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(etat(0, 900), 0, rgba);
    const y = Math.round(ligneAPlat(4.2)) + 1;
    const clarte = (x: number) => {
      const i = (y * W + x) * 4;
      return rgba[i] + rgba[i + 1] + rgba[i + 2];
    };
    expect(clarte(W / 2 + 20)).toBeLessThan(0.8 * clarte(W / 2 + 70));
    expect(clarte(W / 2 - 20)).toBeLessThan(0.8 * clarte(W / 2 - 70));
  });

  it('dessine le même état deux fois de la même façon', () => {
    const rendu = new RenduDeLaRoute();
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    const e = etat(1, 1700);
    rendu.dessiner(e, 0.5, a);
    rendu.dessiner(e, 0.5, b);
    expect(a).toEqual(b);
    void traceEnCours(e);
  });

  it('ne dit « unie » qu’une ligne dont tout le sol a la même profondeur et le même palier, sans ombre', () => {
    // La passe finale s'y fie : sur une ligne unie, elle ne regarde plus que la teinte du pixel (`couleursDeLaLigne`).
    const rendu = new RenduDeLaRoute();
    const dedans = rendu as unknown as { unie: Uint8Array; genre: Uint8Array; prof: Float32Array; palier: Uint8Array; ombrage: Uint8Array };
    const rgba = new Uint8ClampedArray(W * H * 4);
    let unies = 0;
    let autres = 0;
    for (let k = 0; k < 30; k++) {
      const etape = k % ETAPES.length;
      const t = tracer(GRAINE_DU_JEU, etape);
      // Un point sur trois dans un passage imposé (le tunnel, le pont, la gare…), les autres partout sur la course.
      const p = t.passages[Math.floor(k / 3) % Math.max(1, t.passages.length)];
      const z = k % 3 === 0 && p ? ((p.debut + p.fin) / 2) * TRONCON : ((k * 0.37) % 1) * (t.longueur - 10);
      rendu.dessiner(etat(etape, z, ((k % 3) - 1) * 0.5), 0.3, rgba);
      let fautes = 0;
      for (let y = 0; y < VUE_H; y++) {
        if (dedans.unie[y] !== 1) {
          autres++;
          continue;
        }
        unies++;
        let premier = -1;
        for (let j = y * W; j < (y + 1) * W; j++) {
          if (dedans.genre[j] !== GENRE.sol) continue;
          if (premier < 0) premier = j;
          if (dedans.prof[j] !== dedans.prof[premier] || dedans.palier[j] !== dedans.palier[premier] || dedans.ombrage[j] !== 0) fautes++;
        }
      }
      expect(fautes).toBe(0);
    }
    // Les deux chemins de la passe finale ont servi.
    expect(unies).toBeGreaterThan(0);
    expect(autres).toBeGreaterThan(0);
  });
});
