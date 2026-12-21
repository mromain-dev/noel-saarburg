/**
 * Le noyau de la ville : la lumière de la nuit, quatre pixels à la fois (WebAssembly SIMD), et le halo des fenêtres.
 *
 * Le même calcul que `eclairerLaLigne`, `faireLeHalo` et `ajouterLeHalo` (src/ville/lumiere.ts), qui restent la référence et le
 * secours : ce qui change ici se change là-bas, et un essai compare les deux images (tests/ville-noyau.test.ts).
 * Compilé par `npm run noyaux` (clang et wasm-ld) dans src/noyaux/ville.wasm.ts. Aucune bibliothèque, aucune allocation :
 * TypeScript range tout dans la mémoire du noyau et donne les adresses (`adresses`) et les réglages (`reglages`), dans l'ordre d'ici.
 */
#include <wasm_simd128.h>

typedef unsigned char u8;
typedef signed char i8;
typedef short i16;
typedef int i32;
typedef unsigned u32;
typedef float f32;
#define EXPORT(nom) __attribute__((export_name(#nom)))

/** Ce qu'est un pixel, et ce que fait sa teinte (src/ville/lumiere.ts). */
enum { FINI, SOL, FACE, DEBOUT };
enum { BRILLE = 1, REFLET = 2 };
#define LAMPES 3
#define DEVANT_LE_PORTEUR 0.3f
#define RAYON_DU_HALO 2

typedef struct { f32 x, y, h, rayon, r, g, b, vacille; } Lampe;
typedef struct { i32 nu, nv; const f32 *vues; const u8 *lune; } Grille;
typedef struct { f32 bas, haut, vuesDuBas[1 + LAMPES], vuesDuHaut[1 + LAMPES]; } Debout;

typedef struct {
  i32 largeur, hauteur;
  // Le tampon de la vue, un nombre par pixel.
  const u32 *base;
  const u8 *sorte, *drapeaux;
  const i8 *porteur;
  const f32 *z, *nx, *ny, *nz, *voile, *creux;
  const i16 *ref;
  const f32 *u, *v;
  // Les tables, faites une fois.
  const f32 *penteX, *penteY, *regard, *trame;
  // L'image éclairée, et le halo.
  u32 *sortie;
  f32 *halo, *passe;
  // Les ombres de la ville.
  i32 solL, solH;
  const f32 *sol;
  const u8 *solSousLaLune;
  const Grille *grilles;
  const Debout *debouts;
  // Les lampes fixes, et leur rectangle dans la vue : x0, x1, y0, y1, puis le numéro de la lampe.
  const Lampe *lampes;
  const i32 *rects;
  i32 nRects, avecPorteur;
} Adresses;

typedef struct {
  f32 pointsParCase;
  f32 ex, ey, fx, fy, rx, ry, oeil;
  f32 lpx, lpy, lph, forceDePeter, pr, pg, pb, rayon2;
  f32 lnx, lny, lnz, lr, lg, lb, refletLune;
  f32 n0, n1, n2, forceDesCreux, f0, f1, f2, paliers, lumiereMax, genou;
  f32 haloR, haloG, haloB, haloForce;
} Reglages;

static Adresses a;
static Reglages p;
EXPORT(adresses) Adresses *adresses(void) { return &a; }
EXPORT(reglages) Reglages *reglages(void) { return &p; }
/** Où commence la mémoire libre : TypeScript y range ses tableaux. */
extern u8 __heap_base;
EXPORT(libre) u8 *libre(void) { return &__heap_base; }

static inline f32 borne(f32 v, f32 min, f32 max) { return v < min ? min : v > max ? max : v; }

/** Lecture lissée d'une grille de L × H valeurs, bords répétés (`lisser`). */
static f32 lisser(const f32 *val, i32 L, i32 H, f32 gx, f32 gy) {
  const f32 x = borne(gx, 0, L - 1), y = borne(gy, 0, H - 1);
  const i32 x0 = (i32)x, y0 = (i32)y;
  const i32 x1 = x0 + 1 < L ? x0 + 1 : L - 1, y1 = y0 + 1 < H ? y0 + 1 : H - 1;
  const f32 fx = x - x0, fy = y - y0;
  const f32 c0 = val[y0 * L + x0], c1 = val[y0 * L + x1], c2 = val[y1 * L + x0], c3 = val[y1 * L + x1];
  return c0 + (c1 - c0) * fx + (c2 - c0 + (c3 - c2 - c1 + c0) * fx) * fy;
}

/** Ce que la lumière k voit du point (gx, gy) d'une grille ; pour la lune, une maille unie se lit d'un octet. */
static inline f32 dansLaGrille(const f32 *vues, const u8 *lune, i32 L, i32 H, i32 k, f32 gx, f32 gy) {
  if (k == 0) {
    const u8 m = lune[(i32)borne(gy, 0, H - 1) * L + (i32)borne(gx, 0, L - 1)];
    if (m != 2) return m;
  }
  return lisser(vues + k * L * H, L, H, gx, gy);
}

/** Ce que la lumière k voit du pixel i, au point (wx, wy, h) de la ville (`TamponDeLumiere.vue`). */
static f32 vueDe(i32 i, i32 k, f32 wx, f32 wy, f32 h) {
  const u8 s = a.sorte[i];
  if (s == SOL) return dansLaGrille(a.sol, a.solSousLaLune, a.solL, a.solH, k, wx * p.pointsParCase - 0.5f, wy * p.pointsParCase - 0.5f);
  if (a.ref[i] < 0) return 1;
  if (s == FACE) {
    const Grille *g = a.grilles + a.ref[i];
    return dansLaGrille(g->vues, g->lune, g->nu, g->nv, k, a.u[i] * g->nu - 0.5f, a.v[i] * g->nv - 0.5f);
  }
  const Debout *d = a.debouts + a.ref[i];
  const f32 f = d->haut > d->bas ? borne((h - d->bas) / (d->haut - d->bas), 0, 1) : 0;
  return d->vuesDuBas[k] + (d->vuesDuHaut[k] - d->vuesDuBas[k]) * f;
}

// Quatre nombres d'un coup : `v128_t` en tient quatre, un par pixel.
typedef v128_t quatre;
#define V(x) wasm_f32x4_splat(x)
#define I(x) wasm_i32x4_splat(x)
#define add wasm_f32x4_add
#define sub wasm_f32x4_sub
#define mul wasm_f32x4_mul
#define divise wasm_f32x4_div
#define max wasm_f32x4_max
#define min wasm_f32x4_min
#define et wasm_v128_and
#define ou wasm_v128_or
/** `oui` là où `masque` est plein, `non` ailleurs. */
#define choisir(oui, non, masque) wasm_v128_bitselect(oui, non, masque)
#define lire wasm_v128_load
#define ecrire wasm_v128_store

/** Quatre octets, élargis en quatre entiers. */
static inline quatre quatreOctets(const u8 *o) { return wasm_u32x4_extend_low_u16x8(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(o))); }
/** Un masque plein là où le drapeau est levé. */
static inline quatre leve(quatre drapeaux, i32 drapeau) { return wasm_i32x4_ne(et(drapeaux, I(drapeau)), I(0)); }
static inline quatre scalaire(quatre ax, quatre ay, quatre az, quatre bx, quatre by, quatre bz) { return add(add(mul(ax, bx), mul(ay, by)), mul(az, bz)); }
/** De la couleur (0 à 255, à virgule) à l'octet, arrondie et bornée. */
static inline quatre enOctet(quatre c) { return wasm_i32x4_min(wasm_u32x4_trunc_sat_f32x4(add(c, V(0.5f))), I(255)); }
static inline quatre emballer(quatre r, quatre g, quatre b) { return ou(ou(enOctet(r), wasm_i32x4_shl(enOctet(g), 8)), ou(wasm_i32x4_shl(enOctet(b), 16), I(0xff000000))); }

/** Le reflet d'une lumière qui vient de (lx, ly, lz) : le cosinus du demi-angle à la puissance 24, donc son carré à la puissance 12. */
static inline quatre eclat(quatre nx, quatre ny, quatre nz, quatre lx, quatre ly, quatre lz, quatre vx, quatre vy, quatre vz) {
  const quatre hx = add(lx, vx), hy = add(ly, vy), hz = add(lz, vz);
  const quatre c = max(scalaire(nx, ny, nz, hx, hy, hz), V(0));
  const quatre h2 = max(scalaire(hx, hy, hz, hx, hy, hz), V(1e-18f));
  const quatre c2 = divise(mul(c, c), h2), c4 = mul(c2, c2), c8 = mul(c4, c4);
  return mul(mul(c8, c8), c8);
}

/** La lumière pliée (`adoucir`), par pas de 1/256, comme la table de la référence. */
static inline quatre plier(quatre l) {
  l = mul(add(min(wasm_f32x4_floor(mul(l, V(256))), V(2047)), V(0.5f)), V(1.0f / 256));
  const quatre genou = V(p.genou), reste = V(1 - p.genou), d = sub(l, genou);
  return choisir(l, add(genou, divise(mul(d, reste), add(reste, d))), wasm_f32x4_le(l, genou));
}

/** La lumière en paliers (`enPaliers`) ; `seuil` : celui de la trame à ce pixel. */
static inline quatre enPaliers(quatre s, quatre seuil) {
  const quatre pv = mul(min(divise(s, V(p.lumiereMax)), V(1)), V(p.paliers));
  const quatre bas = wasm_f32x4_trunc(pv);
  const quatre n = add(bas, et(wasm_f32x4_gt(sub(pv, bas), seuil), V(1)));
  return mul(min(n, V(p.paliers)), V(p.lumiereMax / p.paliers));
}
static inline f32 enPalier(f32 s, f32 seuil) {
  const f32 pv = (s < p.lumiereMax ? s / p.lumiereMax : 1) * p.paliers;
  const i32 bas = (i32)pv, n = bas + (pv - bas > seuil);
  return borne(n, 0, p.paliers) * (p.lumiereMax / p.paliers);
}

/** Un pixel et ce que les lampes fixes lui donnent. */
typedef struct { f32 wx, wy, wh, nx, ny, nz, vx, vy, vz, brillance, seuil, r, g, b, reflet; } Pixel;

/** Les lampes fixes, rares : un pixel à la fois. Celle que tient l'habitant de ce pixel l'éclaire de face (q = −5) ; puis chaque rectangle. */
static void lampesDuPixel(i32 i, i32 x, i32 y, Pixel *o) {
  const i32 tenue = a.porteur[i];
  for (i32 q = -5; q < a.nRects; q += 5) {
    i32 j = tenue;
    if (q < 0) {
      if (tenue < 0) continue;
    } else {
      const i32 *r = a.rects + q;
      if (x < r[0] || x >= r[1] || y < r[2] || y >= r[3]) continue;
      j = r[4];
      if (j == tenue) continue;
    }
    const Lampe *lampe = a.lampes + j;
    const f32 r2 = lampe->rayon * lampe->rayon;
    f32 lx = lampe->x, ly = lampe->y, vue = 1;
    if (j == tenue) {
      lx -= p.fx * DEVANT_LE_PORTEUR;
      ly -= p.fy * DEVANT_LE_PORTEUR;
    } else if ((lx - o->wx) * (lx - o->wx) + (ly - o->wy) * (ly - o->wy) >= r2) continue;
    else vue = vueDe(i, j + 1, o->wx, o->wy, o->wh);
    if (vue <= 0) continue;
    f32 dx = lx - o->wx, dy = ly - o->wy, dz = lampe->h - o->wh;
    const f32 d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= r2 || d2 < 1e-12f) continue;
    const f32 un = 1 / __builtin_sqrtf(d2);
    dx *= un;
    dy *= un;
    dz *= un;
    const f32 face = o->nx * dx + o->ny * dy + o->nz * dz;
    if (face <= 0) continue;
    const f32 att = (1 - d2 / r2) * (1 - d2 / r2);
    const f32 s = enPalier(face * att * lampe->vacille * vue, o->seuil);
    o->r += s * lampe->r;
    o->g += s * lampe->g;
    o->b += s * lampe->b;
    const f32 hx = dx + o->vx, hy = dy + o->vy, hz = dz + o->vz;
    const f32 c = o->nx * hx + o->ny * hy + o->nz * hz, h2 = hx * hx + hy * hy + hz * hz;
    if (c > 0 && h2 > 1e-18f) {
      const f32 c2 = (c * c) / h2, c4 = c2 * c2, c8 = c4 * c4;
      o->reflet += c8 * c8 * c8 * att * o->brillance * vue * 0.7f;
    }
  }
}

/** Éclaire tout le tampon dans `sortie`. */
EXPORT(eclairer) void eclairer(void) {
  const i32 lampes = a.nRects > 0 || a.avecPorteur;
  for (i32 y = 0; y < a.hauteur; y++) {
    const quatre ky = V(a.penteY[y]);
    const quatre seuil = add(V(0.38f), mul(lire(a.trame + (y & 3) * 4), V(0.24f)));
    for (i32 x = 0, i = y * a.largeur; x < a.largeur; x += 4, i += 4) {
      const quatre base = lire(a.base + i);
      if (*(const u32 *)(a.sorte + i) == 0) {
        // Quatre pixels finis (le ciel) : tels quels.
        ecrire(a.sortie + i, ou(base, I(0xff000000)));
        continue;
      }
      const quatre fini = wasm_i32x4_eq(quatreOctets(a.sorte + i), I(FINI));
      const quatre drapeaux = quatreOctets(a.drapeaux + i);
      const quatre telQuel = ou(fini, leve(drapeaux, BRILLE));
      quatre r = wasm_f32x4_convert_i32x4(et(base, I(255)));
      quatre g = wasm_f32x4_convert_i32x4(et(wasm_u32x4_shr(base, 8), I(255)));
      quatre b = wasm_f32x4_convert_i32x4(et(wasm_u32x4_shr(base, 16), I(255)));
      const i32 aEclairer = ~wasm_i32x4_bitmask(telQuel) & 15;
      if (aEclairer) {
        const quatre nx = lire(a.nx + i), ny = lire(a.ny + i), nz = lire(a.nz + i), z = lire(a.z + i);
        const quatre brillance = choisir(V(1), V(0.12f), leve(drapeaux, REFLET));
        // La place du pixel dans la ville, et le regard vers l'œil, pour les reflets.
        const quatre kx = lire(a.penteX + x), inv = lire(a.regard + i);
        const quatre dirX = add(V(p.fx), mul(kx, V(p.rx))), dirY = add(V(p.fy), mul(kx, V(p.ry)));
        const quatre wx = add(V(p.ex), mul(z, dirX)), wy = add(V(p.ey), mul(z, dirY)), wh = sub(V(p.oeil), mul(ky, z));
        const quatre vx = wasm_f32x4_neg(mul(dirX, inv)), vy = wasm_f32x4_neg(mul(dirY, inv)), vz = mul(ky, inv);
        quatre lr = V(p.n0), lg = V(p.n1), lb = V(p.n2), refletLune = V(0), reflet = V(0);

        // La lune : elle n'éclaire que ce qui la regarde et qu'aucune maison ne cache.
        const quatre face = scalaire(nx, ny, nz, V(p.lnx), V(p.lny), V(p.lnz));
        const i32 versElle = wasm_i32x4_bitmask(wasm_f32x4_gt(face, V(0))) & aEclairer;
        if (versElle) {
          _Alignas(16) f32 vues[4] = {0, 0, 0, 0}, px[4], py[4], ph[4];
          ecrire(px, wx);
          ecrire(py, wy);
          ecrire(ph, wh);
          for (i32 k = 0; k < 4; k++)
            if (versElle >> k & 1) vues[k] = vueDe(i + k, 0, px[k], py[k], ph[k]);
          const quatre vue = lire(vues), s = mul(face, vue);
          lr = add(lr, mul(s, V(p.lr)));
          lg = add(lg, mul(s, V(p.lg)));
          lb = add(lb, mul(s, V(p.lb)));
          refletLune = mul(mul(mul(eclat(nx, ny, nz, V(p.lnx), V(p.lny), V(p.lnz), vx, vy, vz), vue), brillance), V(p.refletLune));
        }

        // La lanterne de Peter : près de l'œil, elle ne laisse pas d'ombre visible.
        const quatre dx = sub(V(p.lpx), wx), dy = sub(V(p.lpy), wy), dz = sub(V(p.lph), wh);
        const quatre d2 = max(scalaire(dx, dy, dz, dx, dy, dz), V(1e-12f)), deFace = scalaire(nx, ny, nz, dx, dy, dz);
        const quatre touche = et(wasm_f32x4_lt(d2, V(p.rayon2)), wasm_f32x4_gt(deFace, V(0)));
        if (wasm_i32x4_bitmask(touche) & aEclairer) {
          const quatre loin = sub(V(1), divise(d2, V(p.rayon2))), att = mul(loin, loin);
          const quatre un = divise(V(1), wasm_f32x4_sqrt(d2));
          const quatre s = enPaliers(et(mul(mul(mul(deFace, un), att), V(p.forceDePeter)), touche), seuil);
          lr = add(lr, mul(s, V(p.pr)));
          lg = add(lg, mul(s, V(p.pg)));
          lb = add(lb, mul(s, V(p.pb)));
          reflet = et(mul(mul(eclat(nx, ny, nz, mul(dx, un), mul(dy, un), mul(dz, un), vx, vy, vz), att), brillance), touche);
        }

        if (lampes) {
          Pixel q[4];
          _Alignas(16) f32 t[11][4];
          const quatre champs[11] = {wx, wy, wh, nx, ny, nz, vx, vy, vz, brillance, seuil};
          for (i32 c = 0; c < 11; c++) ecrire(t[c], champs[c]);
          for (i32 k = 0; k < 4; k++) {
            q[k] = (Pixel){t[0][k], t[1][k], t[2][k], t[3][k], t[4][k], t[5][k], t[6][k], t[7][k], t[8][k], t[9][k], t[10][k], 0, 0, 0, 0};
            if (aEclairer >> k & 1) lampesDuPixel(i + k, x + k, y, q + k);
          }
          lr = add(lr, wasm_f32x4_make(q[0].r, q[1].r, q[2].r, q[3].r));
          lg = add(lg, wasm_f32x4_make(q[0].g, q[1].g, q[2].g, q[3].g));
          lb = add(lb, wasm_f32x4_make(q[0].b, q[1].b, q[2].b, q[3].b));
          reflet = add(reflet, wasm_f32x4_make(q[0].reflet, q[1].reflet, q[2].reflet, q[3].reflet));
        }

        // Les creux reçoivent moins de toutes les lumières ; puis la lumière se plie, et les reflets s'ajoutent.
        const quatre creux = sub(V(1), mul(V(p.forceDesCreux), lire(a.creux + i)));
        r = choisir(r, add(add(mul(r, plier(mul(lr, creux))), mul(reflet, V(255))), mul(refletLune, V(190))), telQuel);
        g = choisir(g, add(add(mul(g, plier(mul(lg, creux))), mul(reflet, V(235))), mul(refletLune, V(210))), telQuel);
        b = choisir(b, add(add(mul(b, plier(mul(lb, creux))), mul(reflet, V(205))), mul(refletLune, V(255))), telQuel);
      }
      // Le brouillard du lointain, par-dessus la lumière ; ce qui est fini l'a déjà.
      const quatre voile = wasm_v128_andnot(lire(a.voile + i), fini);
      ecrire(a.sortie + i, emballer(add(r, mul(sub(V(p.f0), r), voile)), add(g, mul(sub(V(p.f1), g), voile)), add(b, mul(sub(V(p.f2), b), voile))));
    }
  }
}

/** Un flou en boîte le long des lignes du rectangle : une somme qui glisse. */
static void flouterLesLignes(const f32 *de, f32 *vers, i32 x0, i32 x1, i32 y0, i32 y1) {
  const i32 longueur = x1 - x0;
  for (i32 y = y0; y < y1; y++) {
    const f32 *d = de + y * a.largeur + x0;
    f32 *o = vers + y * a.largeur + x0, somme = 0;
    for (i32 k = 0; k < RAYON_DU_HALO && k < longueur; k++) somme += d[k];
    for (i32 k = 0; k < longueur; k++) {
      if (k + RAYON_DU_HALO < longueur) somme += d[k + RAYON_DU_HALO];
      if (k > RAYON_DU_HALO) somme -= d[k - RAYON_DU_HALO - 1];
      o[k] = somme * (1.0f / (2 * RAYON_DU_HALO + 1));
    }
  }
}
/** Le même flou, le long des colonnes : toutes avancent ensemble, quatre par quatre. */
static void flouterLesColonnes(const f32 *de, f32 *vers, i32 x0, i32 x1, i32 y0, i32 y1) {
  const i32 L = a.largeur;
  for (i32 x = x0; x < x1; x += 4) {
    quatre somme = V(0);
    for (i32 y = y0; y < y0 + RAYON_DU_HALO && y < y1; y++) somme = add(somme, lire(de + y * L + x));
    for (i32 y = y0; y < y1; y++) {
      if (y + RAYON_DU_HALO < y1) somme = add(somme, lire(de + (y + RAYON_DU_HALO) * L + x));
      if (y - y0 > RAYON_DU_HALO) somme = sub(somme, lire(de + (y - RAYON_DU_HALO - 1) * L + x));
      ecrire(vers + y * L + x, mul(somme, V(1.0f / (2 * RAYON_DU_HALO + 1))));
    }
  }
}

/** Le rectangle du halo de l'image d'avant ; vide : rien ne brille. */
static i32 hx0, hx1, hy0, hy1;

/** La part de chaque pixel qui brille, floutée deux fois (`faireLeHalo`). Le rectangle va par quatre colonnes. */
static void faireLeHalo(void) {
  hx0 = a.largeur;
  hy0 = a.hauteur;
  hx1 = hy1 = 0;
  for (i32 y = 0; y < a.hauteur; y++)
    for (i32 x = 0, i = y * a.largeur; x < a.largeur; x += 4, i += 4) {
      const quatre brille = wasm_v128_andnot(leve(quatreOctets(a.drapeaux + i), BRILLE), wasm_i32x4_eq(quatreOctets(a.sorte + i), I(FINI)));
      ecrire(a.halo + i, et(sub(V(1), lire(a.voile + i)), brille));
      if (!wasm_v128_any_true(brille)) continue;
      if (x < hx0) hx0 = x;
      if (x + 4 > hx1) hx1 = x + 4;
      if (y < hy0) hy0 = y;
      hy1 = y + 1;
    }
  if (hx1 == 0) return;
  hx0 = hx0 > 4 ? hx0 - 4 : 0;
  hx1 = hx1 + 4 < a.largeur ? hx1 + 4 : a.largeur;
  hy0 = hy0 > 2 * RAYON_DU_HALO ? hy0 - 2 * RAYON_DU_HALO : 0;
  hy1 = hy1 + 2 * RAYON_DU_HALO < a.hauteur ? hy1 + 2 * RAYON_DU_HALO : a.hauteur;
  for (i32 k = 0; k < 2; k++) {
    flouterLesLignes(a.halo, a.passe, hx0, hx1, hy0, hy1);
    flouterLesColonnes(a.passe, a.halo, hx0, hx1, hy0, hy1);
  }
}

/** Ajoute le halo à l'image éclairée (`ajouterLeHalo`) ; `refaire` : la vue a changé, ce qui brille aussi. */
EXPORT(halo) void halo(i32 refaire) {
  if (refaire) faireLeHalo();
  for (i32 y = hy0; y < hy1; y++)
    for (i32 x = hx0, i = y * a.largeur + hx0; x < hx1; x += 4, i += 4) {
      const quatre c = lire(a.halo + i);
      const quatre brille = wasm_v128_andnot(leve(quatreOctets(a.drapeaux + i), BRILLE), wasm_i32x4_eq(quatreOctets(a.sorte + i), I(FINI)));
      const quatre la = wasm_v128_andnot(wasm_f32x4_ge(c, V(0.004f)), brille);
      if (!wasm_v128_any_true(la)) continue;
      const quatre vide = max(sub(V(1), c), V(0));
      const quatre k = et(mul(mul(mul(c, vide), vide), V(p.haloForce)), la);
      const quatre image = lire(a.sortie + i);
      const quatre r = wasm_f32x4_convert_i32x4(et(image, I(255)));
      const quatre g = wasm_f32x4_convert_i32x4(et(wasm_u32x4_shr(image, 8), I(255)));
      const quatre b = wasm_f32x4_convert_i32x4(et(wasm_u32x4_shr(image, 16), I(255)));
      ecrire(a.sortie + i, emballer(add(r, mul(V(p.haloR), k)), add(g, mul(V(p.haloG), k)), add(b, mul(V(p.haloB), k))));
    }
}
