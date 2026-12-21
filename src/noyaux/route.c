/**
 * Le noyau de la route, ses cinq boucles les plus chaudes (src/route/rendu.ts) : le panorama du lointain, la neige sur la chaussée,
 * les dessins posés sur l'image, la passe finale (la couleur de chaque pixel), les faisceaux des phares dans le brouillard.
 *
 * Le même calcul que le TypeScript, dans le même ordre, en nombres de 64 bits : l'image est la même au bit près (tests/noyaux.test.ts).
 * Ce qui va plus vite dans la passe finale : le ciel se pose seize pixels à la fois ; ce qui ne dépend que de la profondeur se garde d'un pixel au suivant
 * (un sapin entier est à la même distance) ; et ce qui est debout se calcule quatre pixels à la fois en nombres de 32 bits, trop courts
 * pour être toujours justes : un pixel dont une couleur tombe à un cheveu de l'arrondi (un sur cent) se refait en 64 bits.
 * À recompiler après une retouche : npm run noyaux.
 */
#include <stdint.h>
#include <wasm_simd128.h>

#define EXPORT(nom) __attribute__((export_name(nom)))

/** La sorte d'un pixel : GENRE dans src/route/lumiere.ts. */
enum { CIEL = 0, SOL = 1, ROND = 2, PLAT = 3, PAROI_GAUCHE = 4, PAROI_DROITE = 5, VOUTE = 6 };

extern uint8_t __heap_base;
/** La première adresse libre, où le TypeScript range ses tableaux. */
EXPORT("libre") uint32_t libre(void) { return (uint32_t)&__heap_base; }

/** Où sont les tableaux. L'ordre est celui de `brancherLeNoyau` (src/route/rendu.ts). */
typedef struct {
  uint8_t *ib, *palier, *genre;
  float *prof;
  int8_t *cote, *pente;
  uint8_t *ombrage;
  /** Les lignes unies : tout leur sol a la même profondeur et le même palier, sans ombre. */
  const uint8_t *unie;
  const int32_t *ciel;
  /** 256 teintes par palier de brouillard, à l'air libre et dans le tunnel. */
  const int32_t *teintes, *teintesDuTunnel;
  const uint8_t *estBrille, *remap;
  /** Quatre nombres par couleur : rouge, vert, bleu, rien. */
  const double *palette;
  /** Pour chaque mètre, la première lampe qui y porte ; les lampes, quatre nombres chacune : X, Y, Z, sa sorte. */
  const int16_t *premiereLampe;
  const double *lampes;
  /** Par sorte de lampe (le tunnel, le lampadaire, le gyrophare) : son rayon, sa force, sa couleur, et trois places vides. */
  const double *sortes;
  /** Les seize seuils de la trame. */
  const double *trame;
  int32_t *sortie;
} Adresses;
static Adresses A;
EXPORT("adresses") uint32_t adresses(void) { return (uint32_t)&A; }

/** Les nombres de l'image. L'ordre est celui de `parLeNoyau` (src/route/rendu.ts). */
typedef struct {
  double largeur, hauteur, focale, horizon, cameraH, portee, rayonMax, paliers, paliersDeLumiere, lumiereMax;
  double glace, verglas, soleil, phares, nbLampes;
  double nuit, camZ, tDebut, tFin, forceNuit, intensite, voile;
  double vers[3], couleurDuSoleil[3], forceDuSoleil, seuil, ombreDuSoleil;
  double couleurDesPhares[3], debut, porteeDesPhares, fin, chaleur, ombreLoin;
  double ambiance[3], ambianceDuTunnel[3], brume[3], ombreDeLaVoiture;
} Reglages;
static Reglages R;
EXPORT("reglages") uint32_t reglages(void) { return (uint32_t)&R; }

/** La palette de la ligne : la teinte du sol déjà calculée, et pour quelle ligne, quelle profondeur, quel palier. */
static struct { int32_t ligne; float d; int32_t p, couleur; } memo[256];
static int32_t ligne;
/** La même, sur une ligne unie : la teinte suffit. Zéro : pas encore calculée (une couleur est opaque, donc jamais nulle). */
static int32_t duSol[256];

/** De −127 à 127 vers −1 à 1 : la division une fois pour toutes. */
static double cote127[256];

static inline v128_t choisir(v128_t test, v128_t oui, v128_t non) { return wasm_v128_bitselect(oui, non, test); }
#define TOUS(d) wasm_f64x2_const_splat(d)

/** Deux composantes `c` sous la lumière `l`, pliée (`plier`, src/route/ciel.ts). */
static inline v128_t plier(v128_t c, v128_t l) {
  const v128_t zero = TOUS(0), un = TOUS(1);
  const v128_t bas = choisir(wasm_f64x2_gt(l, zero), l, zero);
  const v128_t u = choisir(wasm_f64x2_lt(l, TOUS(1.4)), wasm_f64x2_sub(un, wasm_f64x2_div(wasm_f64x2_sub(l, TOUS(0.8)), TOUS(0.6))), zero);
  const v128_t haut = wasm_f64x2_add(TOUS(0.8), wasm_f64x2_mul(TOUS(0.2), wasm_f64x2_sub(un, wasm_f64x2_mul(u, u))));
  return wasm_f64x2_mul(c, choisir(wasm_f64x2_le(l, TOUS(0.8)), bas, haut));
}

/** Deux composantes ramenées entre 0 et 255, arrondies : des entiers, dans les deux premières places. */
static inline v128_t arrondir(v128_t c) {
  const v128_t borne = wasm_f64x2_pmin(wasm_f64x2_pmax(c, TOUS(0)), TOUS(255));
  return wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(borne, TOUS(0.5)));
}

#define QUATRE(d) wasm_f32x4_splat((float)(d))
#define VITE(d) wasm_f32x4_const_splat(d)

/** La palette en nombres de 32 bits, refaite à la première image. */
static float palette32[256][4];

/** Quatre fois la même composante sous la lumière `l`, pliée, voilée de `k` vers `brume`. */
static inline v128_t finir(v128_t c, v128_t l, v128_t k, v128_t brume) {
  const v128_t u = wasm_f32x4_sub(VITE(1), wasm_f32x4_mul(wasm_f32x4_sub(l, VITE(0.8f)), VITE(1 / 0.6f)));
  const v128_t v = wasm_f32x4_pmax(u, VITE(0));
  const v128_t haut = wasm_f32x4_sub(VITE(1), wasm_f32x4_mul(VITE(0.2f), wasm_f32x4_mul(v, v)));
  const v128_t r = wasm_f32x4_mul(c, choisir(wasm_f32x4_le(l, VITE(0.8f)), wasm_f32x4_pmax(l, VITE(0)), haut));
  return wasm_f32x4_add(r, wasm_f32x4_mul(wasm_f32x4_sub(brume, r), k));
}

/**
 * L'arrondi de quatre composantes ; `doute` : celles qui tombent à moins de 1/256 d'un changement d'entier. Une trentaine
 * d'opérations en 32 bits, sur des nombres d'au plus 255, se trompent de moins d'un millième : passé ce doute, l'entier est le bon.
 */
static inline v128_t arrondir4(v128_t c, v128_t *doute) {
  const v128_t plus = wasm_f32x4_add(c, VITE(0.5f)), bas = wasm_f32x4_floor(plus), reste = wasm_f32x4_sub(plus, bas);
  *doute = wasm_v128_or(*doute, wasm_f32x4_gt(wasm_f32x4_abs(wasm_f32x4_sub(reste, VITE(0.5f))), VITE(0.5f - 1 / 256.0f)));
  return wasm_i32x4_trunc_sat_f32x4(bas);
}

/** Ce qu'un paquet de quatre pixels ronds partage : la lumière de l'image, la nuit et le voile à leur distance. */
typedef struct { v128_t vx, vy, vz, seuil, force, ombre, sr, sg, sb, ar, ag, ab, noirci, k, br, bv, bb; } Paquet;

/** Quatre pixels ronds d'une même distance, au soleil ou à la lune. Rend ceux qu'il faut refaire, un bit chacun. */
static inline int ronds(int o, const Paquet *P) {
  const v128_t cx = wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(A.cote + o)));
  const v128_t cy = wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(A.pente + o)));
  // 1 - nx² - ny², en entiers (en cent vingt-septièmes) : sans erreur, la racine n'a rien à grossir.
  const v128_t m = wasm_i32x4_sub(wasm_i32x4_const_splat(127 * 127), wasm_i32x4_add(wasm_i32x4_mul(cx, cx), wasm_i32x4_mul(cy, cy)));
  const v128_t nz = wasm_f32x4_sqrt(wasm_f32x4_convert_i32x4(wasm_i32x4_max(m, wasm_i32x4_const_splat(0))));
  const v128_t versLui = wasm_f32x4_sub(wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_convert_i32x4(cx), P->vx), wasm_f32x4_mul(wasm_f32x4_convert_i32x4(cy), P->vy)), wasm_f32x4_mul(nz, P->vz));
  const v128_t terme = wasm_f32x4_mul(P->force, wasm_f32x4_sub(versLui, P->seuil));
  const v128_t clair = wasm_f32x4_pmax(terme, VITE(0));
  const v128_t ombre = wasm_f32x4_mul(wasm_f32x4_pmax(P->ombre, wasm_f32x4_add(VITE(1), wasm_f32x4_pmin(terme, VITE(0)))), P->noirci);
  // Les quatre couleurs du dessin, rangées par composante.
  const v128_t a = wasm_v128_load(palette32[A.remap[A.ib[o]]]), b = wasm_v128_load(palette32[A.remap[A.ib[o + 1]]]);
  const v128_t c = wasm_v128_load(palette32[A.remap[A.ib[o + 2]]]), d = wasm_v128_load(palette32[A.remap[A.ib[o + 3]]]);
  const v128_t ab = wasm_i32x4_shuffle(a, b, 0, 4, 1, 5), cd = wasm_i32x4_shuffle(c, d, 0, 4, 1, 5);
  const v128_t ab2 = wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), cd2 = wasm_i32x4_shuffle(c, d, 2, 6, 3, 7);
#define LUMIERE(s, amb) wasm_f32x4_add(wasm_f32x4_mul(s, clair), wasm_f32x4_mul(amb, ombre))
  // Ni soleil ni ombre (ou presque) : le TypeScript prend alors la teinte dans sa table, arrondie deux fois. À refaire aussi.
  v128_t doute = wasm_f32x4_lt(wasm_f32x4_abs(terme), VITE(1e-5f));
  const v128_t r = arrondir4(finir(wasm_i64x2_shuffle(ab, cd, 0, 2), LUMIERE(P->sr, P->ar), P->k, P->br), &doute);
  const v128_t v = arrondir4(finir(wasm_i64x2_shuffle(ab, cd, 1, 3), LUMIERE(P->sg, P->ag), P->k, P->bv), &doute);
  const v128_t e = arrondir4(finir(wasm_i64x2_shuffle(ab2, cd2, 0, 2), LUMIERE(P->sb, P->ab), P->k, P->bb), &doute);
#undef LUMIERE
  const v128_t couleur = wasm_v128_or(wasm_v128_or(r, wasm_i32x4_shl(v, 8)), wasm_v128_or(wasm_i32x4_shl(e, 16), wasm_i32x4_const_splat((int32_t)0xff000000)));
  wasm_v128_store(A.sortie + o, couleur);
  return (int)wasm_i32x4_bitmask(doute);
}

/** Combien de pixels, de 1 à 16 à partir de `o`, ont la sorte `g` du premier. */
static inline int semblables(int o, int g) {
  const uint32_t autres = ~(uint32_t)wasm_i8x16_bitmask(wasm_i8x16_eq(wasm_v128_load(A.genre + o), wasm_i8x16_splat((int8_t)g)));
  return __builtin_ctz(autres);
}

/** `n` pixels du sol d'une ligne unie (16 au plus), relus dans sa palette. Rend combien, jusqu'à la première teinte qui y manque. */
static inline int relireLeSol(int o, int n) {
  const uint8_t *t = A.ib + o;
  int32_t *s = A.sortie + o;
  const int32_t premiere = duSol[t[0]];
  if (premiere == 0) return 0;
  if (n == 16 && wasm_i8x16_all_true(wasm_i8x16_eq(wasm_v128_load(t), wasm_i8x16_splat((int8_t)t[0])))) {
    const v128_t c = wasm_i32x4_splat(premiere);
    for (int k = 0; k < 16; k += 4) wasm_v128_store(s + k, c);
    return 16;
  }
  int k = 0;
  for (; k < n; k++) {
    const int32_t c = duSol[t[k]];
    if (c == 0) break;
    s[k] = c;
  }
  return k;
}

/** Les pixels de la ligne `y0` à la ligne `y1` (exclue). */
EXPORT("couleurs")
void couleurs(int y0, int y1) {
  const int W = (int)R.largeur, glace = (int)R.glace, verglas = (int)R.verglas, rayonMax = (int)R.rayonMax, nbLampes = (int)R.nbLampes;
  const int soleil = R.soleil != 0, phares = R.phares != 0, voile = R.voile > 0;
  const double n = R.nuit, dernierPalier = R.paliers - 1, demi = R.largeur / 2;
  if (cote127[1] == 0) {
    for (int i = -128; i < 128; i++) cote127[i & 255] = i / 127.0;
    for (int i = 0; i < 1024; i++) palette32[i >> 2][i & 3] = (float)A.palette[i];
  }
  // Ce qui brille seul et le verglas ne passent pas par quatre : marqués une fois par image, d'après leur teinte.
  uint8_t seul[256];
  for (int q = 0; q < 256; q++) seul[q] = q == glace || A.estBrille[A.remap[q]];
  Paquet P;
  P.vx = QUATRE(R.vers[0] / 127);
  P.vy = QUATRE(R.vers[1] / 127);
  P.vz = QUATRE(R.vers[2] / 127);
  P.seuil = QUATRE(R.seuil);
  P.force = QUATRE(R.forceDuSoleil);
  P.ombre = QUATRE(R.ombreDuSoleil);
  P.sr = QUATRE(R.couleurDuSoleil[0]);
  P.sg = QUATRE(R.couleurDuSoleil[1]);
  P.sb = QUATRE(R.couleurDuSoleil[2]);
  P.ar = QUATRE(R.ambiance[0]);
  P.ag = QUATRE(R.ambiance[1]);
  P.ab = QUATRE(R.ambiance[2]);
  P.br = QUATRE(R.brume[0]);
  P.bv = QUATRE(R.brume[1]);
  P.bb = QUATRE(R.brume[2]);
  P.noirci = P.k = VITE(0);
  // Ce qui ne dépend que de la profondeur, gardé tant qu'elle ne change pas.
  float dVue = -1;
  double proche = 0, noirci = 1;
  int lointain = 0, premiere = 0, parQuatre = 0, pVu = -1;
  // Les pixels à refaire en 64 bits parmi les quatre derniers : un bit chacun, le prochain en bas ; `restent`, combien sont encore à passer.
  int aRefaire = 0, restent = 0;

  for (int y = y0; y < y1; y++) {
    const double cy = (y + 0.5 - R.horizon) / R.focale;
    const int32_t ciel = A.ciel[y];
    const v128_t cielx4 = wasm_i32x4_splat(ciel);
    ligne++;
    const int unie = A.unie[y];
    if (unie) __builtin_memset(duSol, 0, sizeof duSol);
    int x = 0;
    int j = y * W;
    while (x < W) {
      const int g = A.genre[j];
      if (g == CIEL || (g == SOL && unie)) {
        int faits = semblables(j, g);
        if (faits > W - x) faits = W - x;
        if (g == SOL) faits = relireLeSol(j, faits);
        else if (faits == 16) for (int k = 0; k < 16; k += 4) wasm_v128_store(A.sortie + j + k, cielx4);
        else for (int k = 0; k < faits; k++) A.sortie[j + k] = ciel;
        if (faits > 0) {
          x += faits;
          j += faits;
          continue;
        }
      }
      const int ici = x++, o = j++;
      const int q = A.ib[o], om = A.ombrage[o], p = A.palier[o];
      const float df = A.prof[o];
      int aGarder = g == SOL && om == 0;
      if (aGarder && memo[q].ligne == ligne && memo[q].d == df && memo[q].p == p) {
        A.sortie[o] = memo[q].couleur;
        continue;
      }
      if (df != dVue) {
        dVue = df;
        const double d = df;
        proche = 0;
        if (d < R.fin) {
          double devant = 1;
          if (d > R.debut) {
            const double u = (d - R.debut) / (R.fin - R.debut);
            const double k = (d - R.debut) / R.porteeDesPhares;
            devant = (1 - u * u * (3 - 2 * u)) / (1 + k * k);
          }
          proche = devant * R.chaleur * R.forceNuit;
        }
        lointain = d > 16 && n > 0.25;
        if (lointain) {
          double u = (d - 16) / 95;
          if (u > 1) u = 1;
          noirci = 1 - R.ombreLoin * R.intensite * u * u * (3 - 2 * u);
        }
        const int m = d < R.portee ? (int)__builtin_floor(d) + rayonMax : -1;
        premiere = m < 0 ? nbLampes : A.premiereLampe[m];
        // Loin des lampes et hors du tunnel, à l'heure où le soleil ou la lune éclaire : les pixels ronds vont par quatre.
        const double zAbs = R.camZ + d;
        parQuatre = soleil && R.forceDuSoleil != 0 && !(zAbs >= R.tDebut && zAbs < R.tFin) && !(premiere < nbLampes && A.lampes[4 * premiere + 2] < d + R.rayonMax);
        P.noirci = QUATRE(phares && lointain ? noirci : 1);
        pVu = -1;
      }
      if (restent > 0) {
        restent--;
        const int refaire = aRefaire & 1;
        aRefaire >>= 1;
        if (!refaire) continue;
      } else if (g == ROND && parQuatre && om == 0 && !seul[q]) {
        // Combien des quatre vont ensemble. Les autres se calculent pour rien, et seront recouverts : ils viennent après.
        int n4 = 1;
        while (n4 < 4 && x + n4 <= W && A.genre[o + n4] == ROND && A.ombrage[o + n4] == 0 && A.palier[o + n4] == p && A.prof[o + n4] == df && !seul[A.ib[o + n4]]) n4++;
        if (p != pVu) {
          pVu = p;
          P.k = QUATRE(p > 0 && voile ? (R.voile * p) / dernierPalier : 0);
        }
        aRefaire = ronds(o, &P) & ((1 << n4) - 1);
        if (aRefaire == 0) {
          x += n4 - 1;
          j += n4 - 1;
          continue;
        }
        restent = n4 - 1;
        const int refaire = aRefaire & 1;
        aRefaire >>= 1;
        if (!refaire) continue;
      }
      const int eclat = q == glace;
      const int i = eclat ? verglas : A.remap[q];
      if (A.estBrille[i]) {
        A.sortie[o] = A.teintes[256 * p + i];
        continue;
      }
      double reflet = eclat && soleil ? 1 - n : 0;
      const double d = df, zAbs = R.camZ + d;
      const int dansLeTunnel = (g >= PAROI_GAUCHE && g <= VOUTE) || (zAbs >= R.tDebut && zAbs < R.tFin);
      double nx = 0, ny = 0, nz = -1;
      switch (g) {
        case SOL: ny = 1; nz = 0; break;
        case ROND: {
          nx = cote127[(uint8_t)A.cote[o]];
          ny = cote127[(uint8_t)A.pente[o]];
          const double c = 1 - nx * nx - ny * ny;
          nz = -__builtin_sqrt(c > 0 ? c : 0);
          break;
        }
        case PAROI_GAUCHE: nx = 1; nz = 0; break;
        case PAROI_DROITE: nx = -1; nz = 0; break;
        case VOUTE: ny = -1; nz = 0; break;
      }
      double lr = 0, lg = 0, lb = 0, ombre = 1;
      if (soleil && !dansLeTunnel && (g == ROND || g == PLAT)) {
        const double terme = R.forceDuSoleil * (nx * R.vers[0] + ny * R.vers[1] + nz * R.vers[2] - R.seuil);
        if (terme > 0) {
          lr += R.couleurDuSoleil[0] * terme;
          lg += R.couleurDuSoleil[1] * terme;
          lb += R.couleurDuSoleil[2] * terme;
        } else ombre = 1 + terme > R.ombreDuSoleil ? 1 + terme : R.ombreDuSoleil;
      }
      if (phares) {
        if (g == SOL && proche > 0) {
          lr += R.couleurDesPhares[0] * proche;
          lg += R.couleurDesPhares[1] * proche;
          lb += R.couleurDesPhares[2] * proche;
          if (eclat && proche > reflet) reflet = proche;
        }
        if (!dansLeTunnel && lointain) ombre *= noirci;
      }
      if (premiere < nbLampes && A.lampes[4 * premiere + 2] < d + R.rayonMax) {
        aGarder = 0;
        const double X = ((ici + 0.5 - demi) * d) / R.focale, Y = R.cameraH - cy * d;
        // Ce que donne chaque sorte de lampe : le tunnel, les lampadaires, le gyrophare.
        double recu[3] = { 0, 0, 0 };
        for (int k = premiere; k < nbLampes && A.lampes[4 * k + 2] < d + R.rayonMax; k++) {
          const double *l = A.lampes + 4 * k;
          const int s = (int)l[3];
          const double dx = l[0] - X, dy = l[1] - Y, dz = l[2] - d, d2 = dx * dx + dy * dy + dz * dz;
          const double rayon = A.sortes[8 * s], force = A.sortes[8 * s + 1];
          if (d2 >= rayon * rayon) continue;
          const double a = 1 - d2 / (rayon * rayon), norme = __builtin_sqrt(d2);
          const double cos = (dx * nx + dy * ny + dz * nz) / (norme != 0 ? norme : 1);
          if (cos <= 0) continue;
          recu[s] += force * a * a * cos;
        }
        // Le gyrophare d'abord, puis le tunnel, puis les lampadaires, chacun ramené à ses paliers (`enPaliers`, src/gfx/lumiere.ts).
        for (int t = 0; t < 3; t++) {
          const int s = t == 0 ? 2 : t - 1;
          if (recu[s] <= 0) continue;
          const double part = recu[s] / R.lumiereMax, v = (part > 1 ? 1 : part) * R.paliersDeLumiere;
          const double bas = __builtin_floor(v), reste = v - bas;
          const int haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > A.trame[((y & 3) << 2) | (ici & 3)];
          const double k = bas + haut < R.paliersDeLumiere ? bas + haut : R.paliersDeLumiere;
          const double lum = (k / R.paliersDeLumiere) * R.lumiereMax;
          const double *c = A.sortes + 8 * s + 2;
          lr += c[0] * lum;
          lg += c[1] * lum;
          lb += c[2] * lum;
        }
      }
      if (om > 0) {
        const double f = 1 - (R.ombreDeLaVoiture * om) / 255;
        ombre *= f;
        lr *= f;
        lg *= f;
        lb *= f;
        reflet = 0;
      }
      int32_t couleur;
      if (reflet > 0.35) couleur = A.teintes[256 * p + glace];
      else if (lr == 0 && lg == 0 && lb == 0 && ombre == 1) couleur = (dansLeTunnel ? A.teintesDuTunnel : A.teintes)[256 * p + i];
      else {
        const double *base = dansLeTunnel ? R.ambianceDuTunnel : R.ambiance;
        const double *c = A.palette + 4 * i;
        v128_t rv = plier(wasm_v128_load(c), wasm_f64x2_make(lr + base[0] * ombre, lg + base[1] * ombre));
        v128_t bleu = plier(wasm_v128_load(c + 2), wasm_f64x2_make(lb + base[2] * ombre, 0));
        if (p > 0 && voile) {
          const v128_t k = wasm_f64x2_splat((R.voile * p) / dernierPalier);
          rv = wasm_f64x2_add(rv, wasm_f64x2_mul(wasm_f64x2_sub(wasm_v128_load(R.brume), rv), k));
          bleu = wasm_f64x2_add(bleu, wasm_f64x2_mul(wasm_f64x2_sub(wasm_v128_load64_zero(R.brume + 2), bleu), k));
        }
        const v128_t a = arrondir(rv), b = arrondir(bleu);
        couleur = (int32_t)(0xff000000u | (uint32_t)wasm_i32x4_extract_lane(b, 0) << 16 | (uint32_t)wasm_i32x4_extract_lane(a, 1) << 8 | (uint32_t)wasm_i32x4_extract_lane(a, 0));
      }
      A.sortie[o] = couleur;
      if (aGarder) {
        memo[q].ligne = ligne;
        memo[q].d = df;
        memo[q].p = p;
        memo[q].couleur = couleur;
        duSol[q] = couleur;
      }
    }
  }
}

/** Un pixel vide d'une image (VIDE, src/route/dessins.ts), et la largeur de l'écran. */
enum { VIDE = 255, LARGEUR = 456 };

/** Pose seize octets de `v` en `ou`, là où `m` le permet. */
static inline void poser16(void *ou, v128_t v, v128_t m) { wasm_v128_store(ou, wasm_v128_bitselect(v, wasm_v128_load(ou), m)); }

/**
 * Le panorama, répété en miroir, de la ligne `y` à celle de l'horizon. `depart` : la colonne du premier pixel dans l'image et
 * son miroir bout à bout (de 0 à 2 × pl - 1). `v0` : la première ligne lue.
 */
EXPORT("panorama")
void panorama(const uint8_t *px, int pl, int ph, int v0, int y, int depart, int palier) {
  const v128_t vide = wasm_i8x16_const_splat((int8_t)VIDE), p16 = wasm_i8x16_splat((int8_t)palier), sol = wasm_i8x16_const_splat(SOL);
  for (int v = v0; v < ph; v++, y++) {
    const uint8_t *lu = px + v * pl;
    int j = y * LARGEUR, k = depart;
    const int bout = j + LARGEUR;
    while (j < bout) {
      const int droit = k < pl;
      // Combien de pixels avant que le sens change, ou que la ligne finisse.
      int n = droit ? pl - k : 2 * pl - k;
      if (n > bout - j) n = bout - j;
      const uint8_t *t = droit ? lu + k : lu + 2 * pl - 1 - k;
      int f = 0;
      for (; f + 16 <= n; f += 16) {
        const v128_t b = droit ? wasm_v128_load(t + f) : wasm_v128_load(t - f - 15);
        const v128_t c = droit ? b : wasm_i8x16_shuffle(b, b, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0);
        const v128_t m = wasm_i8x16_ne(c, vide);
        if (!wasm_v128_any_true(m)) continue;
        poser16(A.ib + j + f, c, m);
        poser16(A.palier + j + f, p16, m);
        poser16(A.genre + j + f, sol, m);
      }
      for (; f < n; f++) {
        const uint8_t c = droit ? t[f] : *(t - f);
        if (c == VIDE) continue;
        A.ib[j + f] = c;
        A.palier[j + f] = (uint8_t)palier;
        A.genre[j + f] = SOL;
      }
      j += n;
      k += n;
      if (k >= 2 * pl) k = 0;
    }
  }
}

/** `bruit2` (src/route/rendu.ts) : un nombre de 0 à 1 tiré de deux entiers. */
static double bruit2(int32_t x, int32_t y) {
  uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return (h ^ (h >> 16)) / 4294967296.0;
}

/** Les coins du bruit lisse, gardés par case : `ca`, puis ce qu'on y ajoute selon la place dans la case. */
static struct { int32_t x, y; double base, pente, haut, croix; } coins[64];

/** La neige sur `n` pixels de chaussée à partir de l'indice `o` et de la colonne `x0` (`blanchir`, src/route/rendu.ts). */
EXPORT("blanchir")
void blanchir(int o, int x0, int n, double cx, double dm, double s, int nu, int zg, int yi, double sy, int blanche, int ombre) {
  const v128_t un = TOUS(1), zero = TOUS(0);
  // Le grain ne dépend sur cette ligne que de sa case : la part de `zg` dans le tirage, une fois.
  const v128_t part = wasm_i32x4_splat((int32_t)((uint32_t)zg * 668265263u + (uint32_t)(nu * 31) * 374761393u));
  uint8_t *ib = A.ib + o;
  for (int k = 0; k < n; k += 2) {
    const v128_t x = wasm_f64x2_make(x0 + k, x0 + k + 1);
    const v128_t u = wasm_f64x2_div(wasm_f64x2_sub(x, wasm_f64x2_splat(cx)), wasm_f64x2_splat(dm)), a = wasm_f64x2_abs(u);
    const v128_t t1 = wasm_f64x2_div(wasm_f64x2_sub(a, TOUS(0.28)), TOUS(0.08)), t2 = wasm_f64x2_div(wasm_f64x2_sub(a, TOUS(0.72)), TOUS(0.08));
    const v128_t creux = wasm_f64x2_add(wasm_f64x2_pmax(zero, wasm_f64x2_sub(un, wasm_f64x2_mul(t1, t1))), wasm_f64x2_pmax(zero, wasm_f64x2_sub(un, wasm_f64x2_mul(t2, t2))));
    const v128_t seuil = wasm_f64x2_sub(wasm_f64x2_splat(s * 1.15), wasm_f64x2_mul(creux, TOUS(0.75)));
    // Le bruit n'est jamais négatif : un seuil nul ou moindre ne blanchit rien.
    if (!wasm_v128_any_true(wasm_f64x2_gt(seuil, zero))) continue;
    const v128_t X = wasm_f64x2_add(wasm_f64x2_mul(u, TOUS(3)), TOUS(40)), bx = wasm_f64x2_floor(X), fx = wasm_f64x2_sub(X, bx);
    const v128_t sx = wasm_f64x2_mul(wasm_f64x2_mul(fx, fx), wasm_f64x2_sub(TOUS(3), wasm_f64x2_mul(TOUS(2), fx)));
    const v128_t xi = wasm_i32x4_trunc_sat_f64x2_zero(bx);
    double lisse[2];
    for (int l = 0; l < 2; l++) {
      const int xl = l ? wasm_i32x4_extract_lane(xi, 1) : wasm_i32x4_extract_lane(xi, 0), c = xl & 63;
      if (coins[c].x != xl || coins[c].y != yi) {
        const double ca = bruit2(xl, yi), cb = bruit2(xl + 1, yi), cc = bruit2(xl, yi + 1), cd = bruit2(xl + 1, yi + 1);
        coins[c].x = xl;
        coins[c].y = yi;
        coins[c].base = ca;
        coins[c].pente = cb - ca;
        coins[c].haut = cc - ca;
        coins[c].croix = ca - cb - cc + cd;
      }
      const double sl = l ? wasm_f64x2_extract_lane(sx, 1) : wasm_f64x2_extract_lane(sx, 0);
      lisse[l] = coins[c].base + coins[c].pente * sl + coins[c].haut * sy + coins[c].croix * sl * sy;
    }
    const v128_t g = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(wasm_f64x2_mul(u, wasm_f64x2_splat(nu))));
    v128_t h = wasm_i32x4_add(wasm_i32x4_mul(g, wasm_i32x4_const_splat(374761393)), part);
    h = wasm_i32x4_mul(wasm_v128_xor(h, wasm_u32x4_shr(h, 13)), wasm_i32x4_const_splat(1274126177));
    const v128_t grain = wasm_f64x2_div(wasm_f64x2_convert_low_u32x4(wasm_v128_xor(h, wasm_u32x4_shr(h, 16))), TOUS(4294967296.0));
    const v128_t b = wasm_f64x2_add(wasm_f64x2_mul(TOUS(0.65), wasm_v128_load(lisse)), wasm_f64x2_mul(TOUS(0.35), grain));
    const int claire = (int)wasm_i64x2_bitmask(wasm_f64x2_lt(b, wasm_f64x2_sub(seuil, TOUS(0.1)))), grise = (int)wasm_i64x2_bitmask(wasm_f64x2_lt(b, seuil));
    if (grise & 1) ib[k] = (uint8_t)(claire & 1 ? blanche : ombre);
    if ((grise & 2) && k + 1 < n) ib[k + 1] = (uint8_t)(claire & 2 ? blanche : ombre);
  }
}

/** Une image rangée dans la mémoire du noyau. L'ordre est celui de `rangerLeDessin` (src/route/rendu.ts). */
typedef struct {
  int32_t largeur, hauteur, rond;
  const uint8_t *px;
  /** Pour chaque ligne, son premier et son dernier point plein. */
  const int16_t *bords;
  /** Son relief, ou zéro : la normale de chaque pixel (x, z), sa pente, et le côté où il regarde quand la forme est plate. */
  const float *nx, *nz;
  const int8_t *pentes, *cotes;
} Image;

/** Un arrondi comme `Math.round` : au plus proche, la moitié vers le haut. */
static inline v128_t rond2(v128_t x) {
  const v128_t c = wasm_f64x2_ceil(x);
  return wasm_f64x2_sub(c, wasm_v128_and(wasm_f64x2_gt(wasm_f64x2_sub(c, TOUS(0.5)), x), TOUS(1)));
}

/** Pose l'image `I`, réduite à `lp` par `hp` pixels, son coin en (x0, y0), sur les `vue` premières lignes (`dessin`, src/route/rendu.ts). `teintes` : par quoi remplacer chaque teinte, ou zéro. */
EXPORT("dessin")
void dessin(const Image *I, int x0, int y0, int lp, int hp, int vue, int palier, const uint8_t *teintes, float profondeur) {
  // Des places de plus : passé la fin de la ligne, du vide ; ses derniers pixels se posent alors par seize, comme les autres.
  static int16_t colonne[LARGEUR + 16];
  static uint8_t brut[LARGEUR + 32];
  static int8_t cotes[LARGEUR + 32], pentes[LARGEUR + 32];
  const int dl = I->largeur, dh = I->hauteur, rond = I->rond, relief = I->nx != 0;
  const int i0 = x0 < 0 ? -x0 : 0, i1 = lp < LARGEUR - x0 ? lp : LARGEUR - x0;
#define COLONNE(i) ((i) * dl / lp)
  for (int i = i0; i < i1; i++) colonne[i - i0] = (int16_t)COLONNE(i);
  const v128_t vide = wasm_i8x16_const_splat((int8_t)VIDE), zero = wasm_i8x16_const_splat(0);
  const v128_t p16 = wasm_i8x16_splat((int8_t)palier), g16 = wasm_i8x16_splat(rond || relief ? ROND : PLAT), d4 = wasm_f32x4_splat(profondeur);
  int syVu = -1, a = 0, b = 0;
  for (int j = y0 < 0 ? -y0 : 0; j < hp && y0 + j < vue; j++) {
    const int sy = j * dh / hp;
    const int premier = I->bords[2 * sy];
    if (premier == dl) continue;
    const uint8_t *px = I->px + sy * dl;
    if (sy != syVu) {
      syVu = sy;
      a = premier * lp / dl;
      b = ((I->bords[2 * sy + 1] + 1) * lp + dl - 1) / dl;
      if (b > lp - 1) b = lp - 1;
      while (a < b && px[COLONNE(a)] == VIDE) a++;
      while (b > a && px[COLONNE(b)] == VIDE) b--;
    }
    const int de = a > i0 ? a : i0, n = (b + 1 < i1 ? b + 1 : i1) - de;
    if (n <= 0) continue;
    const int16_t *c = colonne + de - i0;
    if (teintes) for (int k = 0; k < n; k++) brut[k] = teintes[px[c[k]]];
    else for (int k = 0; k < n; k++) brut[k] = px[c[k]];
    wasm_v128_store(brut + n, vide);
    if (relief) {
      const int8_t *t = I->pentes + sy * dl;
      for (int k = 0; k < n; k++) pentes[k] = t[c[k]];
    }
    if (!rond) {
      if (relief) {
        const int8_t *t = I->cotes + sy * dl;
        for (int k = 0; k < n; k++) cotes[k] = t[c[k]];
      }
    } else {
      const float *nx = I->nx + sy * dl, *nz = I->nz + sy * dl;
      const v128_t large = wasm_f64x2_splat(b - a + 1);
      for (int k = 0; k < n; k += 2) {
        const double i = de + k - a;
        const v128_t place = wasm_f64x2_add(wasm_f64x2_make(i, i + 1), TOUS(0.5));
        const v128_t bx = wasm_f64x2_sub(wasm_f64x2_mul(wasm_f64x2_div(place, large), TOUS(2)), TOUS(1));
        v128_t v;
        if (relief) {
          const int c0 = c[k], c1 = k + 1 < n ? c[k + 1] : c0;
          const v128_t cz = wasm_f64x2_sqrt(wasm_f64x2_sub(TOUS(1), wasm_f64x2_mul(bx, bx)));
          const v128_t cote = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_make(nx[c0], nx[c1]), cz), wasm_f64x2_mul(wasm_f64x2_make(nz[c0], nz[c1]), bx));
          const v128_t borne = wasm_f64x2_pmin(wasm_f64x2_pmax(cote, TOUS(-1)), TOUS(1));
          v = wasm_i32x4_sub(wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(wasm_f64x2_mul(borne, TOUS(127)), TOUS(128.5))), wasm_i32x4_const_splat(128));
        } else v = wasm_i32x4_trunc_sat_f64x2_zero(rond2(wasm_f64x2_mul(bx, TOUS(127))));
        cotes[k] = (int8_t)wasm_i32x4_extract_lane(v, 0);
        cotes[k + 1] = (int8_t)wasm_i32x4_extract_lane(v, 1);
      }
    }
    const int q = (y0 + j) * LARGEUR + x0 + de;
    for (int k = 0; k < n; k += 16) {
      const v128_t t = wasm_v128_load(brut + k), m = wasm_i8x16_ne(t, vide);
      if (!wasm_v128_any_true(m)) continue;
      poser16(A.ib + q + k, t, m);
      poser16(A.palier + q + k, p16, m);
      poser16(A.genre + q + k, g16, m);
      poser16(A.ombrage + q + k, zero, m);
      poser16(A.cote + q + k, rond || relief ? wasm_v128_load(cotes + k) : zero, m);
      poser16(A.pente + q + k, relief ? wasm_v128_load(pentes + k) : zero, m);
      const v128_t bas = wasm_i16x8_extend_low_i8x16(m), haut = wasm_i16x8_extend_high_i8x16(m);
      poser16(A.prof + q + k, d4, wasm_i32x4_extend_low_i16x8(bas));
      poser16(A.prof + q + k + 4, d4, wasm_i32x4_extend_high_i16x8(bas));
      poser16(A.prof + q + k + 8, d4, wasm_i32x4_extend_low_i16x8(haut));
      poser16(A.prof + q + k + 12, d4, wasm_i32x4_extend_high_i16x8(haut));
    }
  }
#undef COLONNE
}

/**
 * Les faisceaux des phares dans l'air (`faisceauxDansLAir`, src/route/rendu.ts), de (x0, y0) à (x1, y1), un nombre pair de colonnes.
 * `table` : la lumière cumulée, une page par prise ; `prises` : leurs distances.
 */
EXPORT("faisceaux")
void faisceaux(const double *table, const double *prises, int nPrises, int x0, int x1, int y0, int y1, double densite, double rouge, double vert, double bleu) {
  const int large = x1 - x0, page = large * (y1 - y0);
  const v128_t octet = wasm_i32x4_const_splat(255), opaque = wasm_i32x4_const_splat((int32_t)0xff000000);
  float dVue = -1;
  const double *ici = 0;
  for (int y = y0; y < y1; y++) {
    const float *prof = A.prof + y * LARGEUR + x0;
    int32_t *sortie = A.sortie + y * LARGEUR + x0;
    const int o = (y - y0) * large;
    for (int x = 0; x < large; x += 2) {
      double somme[2];
      for (int l = 0; l < 2; l++) {
        if (prof[x + l] != dVue) {
          dVue = prof[x + l];
          int k = 0;
          while (k < nPrises && prises[k] < dVue) k++;
          ici = table + k * page;
        }
        somme[l] = ici[o + x + l];
      }
      const v128_t s2 = wasm_v128_load(somme);
      if (!wasm_v128_any_true(wasm_f64x2_gt(s2, TOUS(0)))) continue;
      const v128_t f = wasm_f64x2_pmin(TOUS(0.4), wasm_f64x2_mul(wasm_f64x2_mul(s2, TOUS(0.0065)), wasm_f64x2_splat(densite)));
      const v128_t s = wasm_v128_load64_zero(sortie + x);
#define VERS(c, cible) ({ const v128_t v = wasm_f64x2_convert_low_i32x4(wasm_v128_and(c, octet)); \
  wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(wasm_f64x2_add(v, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_splat(cible), v), f)), TOUS(0.5))); })
      const v128_t r = VERS(s, rouge), v = VERS(wasm_u32x4_shr(s, 8), vert), b = VERS(wasm_u32x4_shr(s, 16), bleu);
#undef VERS
      wasm_v128_store64_lane(sortie + x, wasm_v128_or(wasm_v128_or(opaque, r), wasm_v128_or(wasm_i32x4_shl(v, 8), wasm_i32x4_shl(b, 16))), 0);
    }
  }
}
