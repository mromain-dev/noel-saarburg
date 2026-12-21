/**
 * Le noyau de la brume : l'épaisseur du voile et ses paliers, ligne par ligne (src/gfx/brume.ts, « ligneDuBanc » et « ligneDesNappes »).
 *
 * Le même calcul que le TypeScript, dans le même ordre, en nombres de 64 bits : deux colonnes à la fois pour le bruit, puis quatre
 * pixels à la fois pour les paliers, sans une seule condition. Le masque est le même au bit près (tests/noyaux.test.ts).
 * À recompiler après une retouche : npm run noyaux.
 */
#include <stdint.h>
#include <wasm_simd128.h>

#define EXPORT(nom) __attribute__((export_name(nom)))

/** Le champ de bruit : 512 points de large, 128 de haut, 32 par case (CL, CH et CASE dans brume.ts). */
enum { CL = 512, CH = 128, CASE = 32, W = 456 };

extern uint8_t __heap_base;
/** La première adresse libre, où le TypeScript range ses tableaux. */
EXPORT("libre") uint32_t libre(void) { return (uint32_t)&__heap_base; }

/** Une épaisseur par colonne calculée (une sur deux), puis une par pixel ; quatre de plus : on écrit quatre par quatre. */
static float epaisseurs[W / 2 + 8];
static float ligne[W + 8];

/** Le plus grand nombre de 32 bits qui ne dépasse pas `d` : « f > d » donne alors la même réponse en 32 et en 64 bits. */
static float dessous(double d) {
  float f = (float)d;
  if ((double)f > d) {
    union { float f; int32_t i; } u = { f };
    u.i += u.f > 0 ? -1 : 1;
    f = u.f;
  }
  return f;
}

/** Le champ lu en deux points d'un coup, chacun au plus près de ses quatre voisins. */
static inline v128_t lire(const float *champ, v128_t fxe, v128_t fye) {
  const v128_t bx = wasm_f64x2_floor(fxe), by = wasm_f64x2_floor(fye);
  const v128_t fx = wasm_f64x2_sub(fxe, bx), fy = wasm_f64x2_sub(fye, by);
  const v128_t ix = wasm_i32x4_trunc_sat_f64x2_zero(bx), iy = wasm_i32x4_trunc_sat_f64x2_zero(by);
  const v128_t un = wasm_i32x4_const_splat(1), mx = wasm_i32x4_const_splat(CL - 1), my = wasm_i32x4_const_splat(CH - 1);
  const v128_t x0 = wasm_v128_and(ix, mx), x1 = wasm_v128_and(wasm_i32x4_add(x0, un), mx);
  const v128_t l0 = wasm_i32x4_shl(wasm_v128_and(iy, my), 9), l1 = wasm_i32x4_shl(wasm_v128_and(wasm_i32x4_add(iy, un), my), 9);
  const v128_t i00 = wasm_i32x4_add(l0, x0), i01 = wasm_i32x4_add(l0, x1), i10 = wasm_i32x4_add(l1, x0), i11 = wasm_i32x4_add(l1, x1);
#define DEUX(i) wasm_f64x2_make(champ[wasm_i32x4_extract_lane(i, 0)], champ[wasm_i32x4_extract_lane(i, 1)])
  const v128_t a = DEUX(i00), b = DEUX(i01), c = DEUX(i10), d = DEUX(i11);
#undef DEUX
  const v128_t haut = wasm_f64x2_add(a, wasm_f64x2_mul(wasm_f64x2_sub(b, a), fx));
  const v128_t bas = wasm_f64x2_add(c, wasm_f64x2_mul(wasm_f64x2_sub(d, c), fx));
  return wasm_f64x2_add(haut, wasm_f64x2_mul(wasm_f64x2_sub(bas, haut), fy));
}

/** D'une épaisseur sur deux à une par pixel : celle d'entre deux prend la moyenne. */
static void etaler(int colonnes) {
  for (int k = 0; k < colonnes; k += 4) {
    const v128_t a = wasm_v128_load(epaisseurs + k), b = wasm_v128_load(epaisseurs + k + 1);
    const v128_t m = wasm_f32x4_mul(wasm_f32x4_add(a, b), wasm_f32x4_const_splat(0.5f));
    wasm_v128_store(ligne + 2 * k, wasm_i32x4_shuffle(a, m, 0, 4, 1, 5));
    if (k + 2 < colonnes) wasm_v128_store(ligne + 2 * k + 4, wasm_i32x4_shuffle(a, m, 2, 6, 3, 7));
  }
}

/** Ajoute quatre chiffres (de 0 à 4) au masque, chacun à son rang ; les pixels passé `reste` ne bougent pas. */
static inline void ajouter(uint8_t *masque, v128_t chiffres, v128_t rang, int reste) {
  v128_t v = wasm_i32x4_mul(chiffres, rang);
  if (reste < 4) v = wasm_v128_and(v, wasm_i32x4_lt(wasm_i32x4_const(0, 1, 2, 3), wasm_i32x4_splat(reste)));
  if (!wasm_v128_any_true(v)) return;
  const v128_t m = wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(masque));
  const v128_t s = wasm_i16x8_add(m, wasm_i16x8_narrow_i32x4(v, v));
  wasm_v128_store32_lane(masque, wasm_u8x16_narrow_i16x8(s, s), 0);
}

/** Les seuils tramés des quatre pixels qui se répètent sur la ligne, à partir de x0. */
static inline v128_t seuils(const float *trame, int x0, double seuil, double bord) {
  float t[4];
  for (int j = 0; j < 4; j++) t[j] = dessous(seuil + (double)trame[(x0 + j) & 3] * bord);
  return wasm_v128_load(t);
}

/** Vrai vaut -1 : retrancher une comparaison, c'est compter un. */
#define COMPTER(n, test) n = wasm_i32x4_sub(n, test)

/** `masque` : la ligne, à partir du pixel x0 ; `trame` : ses quatre seuils ; `pli0`, `pli1` : les deux lignes du pli ; `houle` et `dessus` : à partir de x0. */
EXPORT("banc")
void banc(uint8_t *masque, int rang, int x0, int largeur, int colonnes, const float *champ, const double *pli0, const double *pli1, double pfy, const double *houle, float *dessus,
          const float *trame, double ye, double echelle, double glisse, double hauteur, double poids) {
#define TOUS(d) wasm_f64x2_splat(d)
  const v128_t demi = TOUS(0.5), zero = TOUS(0), un = TOUS(1), cases = TOUS(CASE);
  for (int k = 0; k < colonnes; k += 2) {
    const v128_t a = wasm_v128_load(pli0 + k), b = wasm_v128_load(pli1 + k);
    const v128_t p = wasm_f64x2_sub(wasm_f64x2_add(a, wasm_f64x2_mul(wasm_f64x2_sub(b, a), TOUS(pfy))), demi);
    const v128_t x = wasm_f64x2_make(x0 + 2 * k, x0 + 2 * k + 2);
    const v128_t u = wasm_f64x2_mul(wasm_f64x2_mul(wasm_f64x2_add(x, TOUS(glisse)), TOUS(0.03)), TOUS(echelle));
    const v128_t fxe = wasm_f64x2_mul(wasm_f64x2_add(u, wasm_f64x2_mul(p, TOUS(1.1))), cases);
    const v128_t h = wasm_f64x2_make(houle[2 * k], houle[2 * k + 2]);
    const v128_t fye = wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_add(TOUS(ye), wasm_f64x2_mul(p, demi)), h), cases);
    v128_t n = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_sub(lire(champ, fxe, fye), demi), TOUS(2.6)), demi);
    n = wasm_f64x2_sub(wasm_f64x2_pmin(wasm_f64x2_pmax(n, zero), un), demi);
    const v128_t f = wasm_f64x2_mul(wasm_f64x2_add(TOUS(hauteur), wasm_f64x2_mul(n, TOUS(0.95))), TOUS(poids));
    wasm_v128_store64_lane(epaisseurs + k, wasm_f32x4_demote_f64x2_zero(f), 0);
  }
  etaler(colonnes);
  const v128_t t0 = seuils(trame, x0, 0.3, 0.1), t1 = seuils(trame, x0, 0.5, 0.1), t2 = seuils(trame, x0, 0.7, 0.1);
  const v128_t s1 = wasm_f32x4_splat(0.5f), s2 = wasm_f32x4_splat(dessous(0.7)), r = wasm_i32x4_splat(rang);
  for (int x = 0; x < largeur; x += 4) {
    const v128_t f = wasm_v128_load(ligne + x), a = wasm_v128_load(dessus + x);
    wasm_v128_store(dessus + x, f);
    v128_t n = wasm_i32x4_const_splat(0);
    COMPTER(n, wasm_f32x4_gt(f, t0));
    COMPTER(n, wasm_f32x4_gt(f, t1));
    COMPTER(n, wasm_f32x4_gt(f, t2));
    // La crête : un palier dense (f) sous une brume plus fine (a). 0,7 n'est pas un nombre de 32 bits : « a < 0,7 » s'écrit « a <= dessous(0,7) ».
    const v128_t dense = wasm_f32x4_gt(f, s2);
    const v128_t plusFine = wasm_v128_bitselect(wasm_f32x4_le(a, s2), wasm_v128_and(wasm_f32x4_gt(f, s1), wasm_f32x4_lt(a, s1)), dense);
    const v128_t crete = wasm_v128_and(wasm_f32x4_gt(a, wasm_f32x4_const_splat(0)), plusFine);
    ajouter(masque + x, wasm_v128_bitselect(wasm_i32x4_const_splat(4), n, crete), r, largeur - x);
  }
}

EXPORT("nappes")
void nappes(uint8_t *masque, int rang, int x0, int largeur, int colonnes, const float *champ, const double *houle, const float *trame, double yn, double glisse, double seuil, double bord) {
  for (int k = 0; k < colonnes; k += 2) {
    const v128_t x = wasm_f64x2_make(x0 + 2 * k, x0 + 2 * k + 2);
    const v128_t fxe = wasm_f64x2_mul(wasm_f64x2_mul(wasm_f64x2_add(x, TOUS(glisse)), TOUS(0.018)), TOUS(CASE));
    const v128_t h = wasm_f64x2_make(houle[2 * k], houle[2 * k + 2]);
    const v128_t fye = wasm_f64x2_mul(wasm_f64x2_add(TOUS(yn), h), TOUS(CASE));
    const v128_t f = wasm_f64x2_mul(wasm_f64x2_sub(lire(champ, fxe, fye), TOUS(seuil)), TOUS(bord));
    wasm_v128_store64_lane(epaisseurs + k, wasm_f32x4_demote_f64x2_zero(f), 0);
  }
  etaler(colonnes);
  const v128_t t = seuils(trame, x0, 0.05, 0.06), r = wasm_i32x4_splat(rang);
  const v128_t s1 = wasm_f32x4_splat(dessous(0.12)), s2 = wasm_f32x4_splat(dessous(0.24)), s3 = wasm_f32x4_splat(dessous(0.42));
  for (int x = 0; x < largeur; x += 4) {
    const v128_t f = wasm_v128_load(ligne + x);
    v128_t n = wasm_i32x4_const_splat(0);
    COMPTER(n, wasm_f32x4_gt(f, t));
    COMPTER(n, wasm_f32x4_gt(f, s1));
    COMPTER(n, wasm_f32x4_gt(f, s2));
    COMPTER(n, wasm_f32x4_gt(f, s3));
    ajouter(masque + x, n, r, largeur - x);
  }
}
