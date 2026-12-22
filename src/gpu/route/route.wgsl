// La lumière et la neige de la route, par-dessus l'image peinte (src/gpu/route/effet.ts). Tout est en mètres vus de la caméra :
// X à droite, Y en haut depuis la route, Z devant, comme dans src/route/lumiere.ts.
const L = 456.;
const VUE_H = 232.;
const HORIZON = 96.;
const FOCALE = 150.;
const CAMERA_H = 3.;
const TRAIT_MAX = 14.;

// Le même ordre que `RANG` (src/gpu/route/envoi.ts).
struct Nombres {
  voiture: vec4f,
  phares: vec4f,
  air: vec4f,
  soleil: vec4f,
  couleurDuSoleil: vec4f,
  sortie: vec4f,
  couleurDeLaSortie: vec4f,
  tunnel: vec4f,
  ambiance: vec4f,
  vol: vec4f,
  brume: vec4f,
  vue: vec4f,
  poudre: vec4f,
  miel: vec4f,
  lampes: array<vec4f, 24>,
}
@group(0) @binding(0) var<uniform> n: Nombres;
// L'image peinte, la profondeur de chaque pixel (0 : l'habillage, posé sur la vitre), sa teinte, et combien chaque teinte brille.
@group(0) @binding(1) var peinte: texture_2d<f32>;
@group(0) @binding(2) var prof: texture_2d<f32>;
@group(0) @binding(3) var teinte: texture_2d<u32>;
@group(0) @binding(4) var brille: texture_2d<f32>;
@group(0) @binding(5) var bruitDeLAir: texture_3d<f32>;
@group(0) @binding(6) var repete: sampler;
@group(0) @binding(7) var lueur: texture_2d<f32>;
@group(0) @binding(8) var lin: sampler;

// Ce qui reste de lumière sous l'éclat blanc et le noir de la fin, peints par-dessus la vue.
fn garde() -> f32 { return (1. - n.tunnel.z) * (1. - n.tunnel.w); }

// Une trame fixe, plus petite qu'un cran de couleur : les longs dégradés dans le noir ne font pas de marches.
fn trame(p: vec2f) -> f32 { return (fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))) - .5) / 255.; }

// La lumière pliée sous le blanc, sans perdre sa teinte : l'or reste de l'or, même en plein cœur.
fn sousLeBlanc(l: vec3f) -> vec3f {
  let m = max(l.r, max(l.g, l.b));
  return l * ((1. - exp(-m)) / max(m, 1e-5));
}

// Le point P vu des phares : de côté, en hauteur, devant (en mètres). Ils suivent la voiture, son cap et ses sauts.
fn vuDesPhares(P: vec3f) -> vec3f {
  let x = P.x - n.voiture.x;
  let z = P.z - 5.5;
  return vec3f(x * n.voiture.z - z * n.voiture.y, P.y - n.voiture.w, x * n.voiture.y + z * n.voiture.z);
}
fn portee(z: f32) -> f32 { return min(1., z / 1.4) / (1. + z * z / 676.) * (1. - smoothstep(22., 62., z)); }

// La lumière que les phares donnent à un flocon : la place, l'ouverture et la portée de `phares` (src/route/lumiere.ts), plus haut à mesure qu'elle s'éloigne.
fn eclairage(P: vec3f) -> f32 {
  let p = vuDesPhares(P);
  if (p.z <= 0.) { return 0.; }
  let u = (p.x + (.62 + p.z * .045) * vec2f(1., -1.)) / (.42 + .55 * p.z);
  let b = pow(max(vec2f(0.), 1. - u * u), vec2f(3.));
  return (b.x + b.y) * (1. - smoothstep(1.2 + .12 * p.z, 2.5 + .34 * p.z, p.y)) * portee(p.z);
}

// Ce que l'air en renvoie : rien au ras de la voiture, puis deux cônes qui naissent en douceur, se rejoignent et se perdent au loin, dans une lueur plus large.
fn cones(P: vec3f) -> f32 {
  let p = vuDesPhares(P);
  if (p.z <= 0.) { return 0.; }
  let u = (p.x + (.62 + p.z * .1) * vec2f(1., -1.)) / (.3 + .22 * p.z);
  let v = (p.y - .65) / (.3 + .13 * p.z);
  let e = exp(-u * u);
  let w = p.x / (.9 + .4 * p.z);
  // Au loin, elle s'efface plus tôt que sur la route : ce qui vient reste net.
  return (e.x + e.y + .5 * exp(-w * w)) * exp(-v * v) * portee(p.z) * smoothstep(0., 5.5, p.z) * (1. - smoothstep(12., 44., p.z)) / (1. + .3 * p.z);
}

// Le long du regard, jusqu'à ce que le pixel touche quelque chose.
const PAS_DU_REGARD = 12;
fn volume(r: vec2f, z: f32) -> f32 {
  // Bien au-dessus de l'horizon, le regard ne croise jamais les faisceaux.
  if (r.y < -.4) { return 0.; }
  let k = log(min(z, 62.) / 5.) / f32(PAS_DU_REGARD);
  if (k <= 0.) { return 0.; }
  var s = 0.;
  for (var i = 0; i < PAS_DU_REGARD; i++) {
    let Z = 5. * exp((f32(i) + .5) * k);
    let P = vec3f(r.x * Z, CAMERA_H - r.y * Z, Z);
    let b = textureSampleLevel(bruitDeLAir, repete, P / 27. + n.air.xyz, 0.).r;
    s += cones(P) * (.75 + .4 * smoothstep(.2, .8, b)) * Z * k;
  }
  return s;
}

// Le jour qui entre par la bouche du tunnel : la lumière accumulée devant ce que touche le regard, plus dense près de la bouche.
fn jour(r: vec2f, z: f32) -> f32 {
  let fin = n.sortie.z;
  let bout = min(z, fin);
  let S = vec3f(r.x * bout, CAMERA_H - r.y * bout, bout);
  let e = (S.xy - n.sortie.xy) / vec2f(6.5, 4.5);
  let autour = 1. / (1. + dot(e, e));
  return autour * (exp((bout - fin) / 11.) - exp(-fin / 11.));
}

// Combien le pixel p brille seul.
fn eclat(p: vec2i) -> f32 { return textureLoad(brille, vec2u(textureLoad(teinte, p, 0).r, 0u), 0).r; }

@fragment fn emettre(i: Plein) -> @location(0) vec4f {
  let q = vec2i(i.pos.xy) * 2;
  var c = vec3f(0.);
  for (var k = 0; k < 4; k++) {
    let p = q + vec2i(k & 1, k >> 1);
    if (p.y >= i32(VUE_H) || textureLoad(prof, p, 0).r <= 0.) { continue; }
    let b = eclat(p);
    if (b > 0.) { c += textureLoad(peinte, p, 0).rgb * b; }
  }
  return vec4f(c / 4., 1.);
}

@fragment fn composer(i: Plein) -> @location(0) vec4f {
  let q = vec2i(i.pos.xy);
  let p = textureLoad(peinte, q, 0).rgb;
  if (i.pos.y >= VUE_H) { return vec4f(p, 1.); }
  let z = textureLoad(prof, q, 0).r;
  if (z <= 0.) { return vec4f(p, 1.); }
  let r = (i.pos.xy - vec2f(L / 2., HORIZON)) / FOCALE;
  // Ce qui brille déborde autour de lui, sans pâlir lui-même.
  var l = textureSampleLevel(lueur, lin, i.uv, 0.).rgb * (n.ambiance.w * (1. - .85 * eclat(q)));
  if (n.phares.w > 0.) {
    // Sur la route et la neige, déjà claires, l'air se voit moins que devant le lointain sombre.
    let clair = smoothstep(.3, .7, dot(p, vec3f(.3, .59, .11)));
    // Ce qui est tout près garde son noir : la voiture noire, un danger, le bord du virage.
    let pres = mix(.3, 1., smoothstep(45., 160., z));
    l += n.miel.rgb * (n.phares.w * (1. - .5 * clair) * pres * volume(r, z));
  }
  if (n.sortie.w > 0.) { l += n.couleurDeLaSortie.rgb * (n.sortie.w * jour(r, z)); }
  if (n.soleil.z > 0.) {
    // L'air devant les lointains se dore du côté du soleil ; ce qui est tout près garde ses teintes.
    let d = length((i.pos.xy - n.soleil.xy) * vec2f(1., 1.4));
    l += n.couleurDuSoleil.rgb * (n.soleil.z * exp(-d / 120.) * (1. - exp(-z / 260.)));
  }
  let s = sousLeBlanc(l * garde());
  return vec4f(p + s * (1. - p) + trame(i.pos.xy) * min(1., 60. * s.r), 1.);
}

struct Halo { @builtin(position) pos: vec4f, @location(0) d: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) z: vec2f }
fn versLEcran(p: vec2f) -> vec4f { return vec4f(p.x / 228. - 1., 1. - p.y / 128., 0., 1.); }

// Un halo : un carré autour de la lampe. Combien on voit la lampe se lit dans la profondeur, en neuf points : elle ne s'allume ni ne s'éteint d'un coup.
@vertex fn halo(@builtin(vertex_index) v: u32, @location(0) o: vec4f, @location(1) c: vec4f) -> Halo {
  let e = max(1., o.z * .4);
  var vus = 0.;
  for (var k = 0; k < 9; k++) {
    let p = clamp(vec2i(o.xy + e * vec2f(f32(k % 3 - 1), f32(k / 3 - 1))), vec2i(0), vec2i(455, 231));
    let z = textureLoad(prof, p, 0).r;
    vus += select(0., 1., z <= 0. || z > o.w - 2.5);
  }
  let coin = vec2f(f32(v & 1u), f32(v >> 1u)) * 2. - 1.;
  let r = o.z * (2.2 + .6 * c.w) + 1.;
  return Halo(versLEcran(o.xy + coin * r), coin, vec4f(c.rgb * smoothstep(.1, .6, vus / 9.), c.w), vec2f(o.w, r / o.z));
}
@fragment fn briller(h: Halo) -> @location(0) vec4f {
  let p = vec2i(h.pos.xy);
  let z = textureLoad(prof, p, 0).r;
  let q = dot(h.d, h.d);
  if (q >= 1. || p.y >= i32(VUE_H) || z <= 0.) { discard; }
  // Ce qui est devant la lampe cache son halo, sans bord franc quand l'air est épais.
  let devant = smoothstep(h.z.x - 4., h.z.x - 2., z);
  let s = q * h.z.y * h.z.y;
  let a = (1. - q) * (1. - q) * (exp(-3.4 * s) + mix(.3, .5, h.c.w) / (1. + 2.5 * s)) * mix(devant, .25 + .75 * devant, .6 * h.c.w);
  let l = sousLeBlanc(mix(1.9, 1.4, h.c.w) * h.c.rgb * a * garde());
  return vec4f(l + trame(h.pos.xy) * min(1., 60. * l.r), 0.);
}

struct Flocon { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) bouts: vec4f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) z: vec2f }
fn projeter(P: vec3f) -> vec2f { return vec2f(L / 2. + P.x * FOCALE / P.z, HORIZON + (CAMERA_H - P.y) * FOCALE / P.z); }

const AUCUN = Flocon(vec4f(0., 0., 2., 1.), vec4f(0.), vec4f(0.), vec2f(0.));

// Un flocon au point P : le trait du chemin qu'il vient de faire, au pixel, comme `poserLesPoints` (src/route/effets.ts) ;
// il prend la lumière de l'endroit où il est. `phares` : celle qu'il reçoit des phares.
fn poser(P: vec3f, presence: f32, phares: f32, epais: bool, v: u32) -> Flocon {
  if (P.z < .5 || presence <= 0. || (P.z >= n.tunnel.x && P.z < n.tunnel.y)) { return AUCUN; }
  let tete = projeter(P);
  var d = tete - projeter(P - n.vol.xyz * n.vue.z);
  d *= min(1., TRAIT_MAX / max(length(d), .001));
  let a = floor(tete);
  let b = floor(tete - d);
  // La lumière reçue : l'ambiance, les phares, les lampes ; pliée, elle ne dépasse pas le blanc du flocon.
  let gros = select(0., 1., P.z < 3. || (epais && phares > .4 && P.z < 20.));
  var l = n.ambiance.rgb + n.phares.rgb * phares;
  for (var k = 0u; k < u32(n.vue.w); k++) {
    let o = n.lampes[2u * k];
    let e = o.xyz - P;
    let q = max(0., 1. - dot(e, e) / (o.w * o.w));
    l += n.lampes[2u * k + 1u].rgb * q * q;
  }
  let u = min(vec3f(1.), max(vec3f(0.), l - .8) / .6);
  var c = vec3f(238., 238., 255.) / 255. * select(.8 + .2 * (1. - (1. - u) * (1. - u)), l, l <= vec3f(.8));
  // Dans les phares, il en prend la couleur : dorée autrefois.
  c *= mix(vec3f(1.), n.phares.rgb, .7 * min(1., phares));
  c = mix(c, n.brume.rgb, n.brume.w * clamp((P.z - n.vue.x) / (n.vue.y - n.vue.x), 0., 1.));
  // L'éclat blanc et le noir de la fin passent par-dessus les flocons aussi.
  c = mix(c, vec3f(1.), n.tunnel.z) * (1. - n.tunnel.w);
  let coin = mix(min(a, b), max(a, b) + 1. + gros, vec2f(f32(v & 1u), f32(v >> 1u)));
  return Flocon(versLEcran(coin), vec4f(a, b), vec4f(c, presence), vec2f(P.z, gros));
}
@vertex fn flocon(@builtin(vertex_index) v: u32, @location(0) f: vec4f) -> Flocon {
  let P = f.xyz + n.vol.xyz * n.vol.w;
  return poser(P, f.w, n.air.w * eclairage(P), true, v);
}

// La neige fine, qui ne se voit que dans les phares : une boîte de flocons devant la voiture, qui se répète et reste en place dans le monde.
const BOITE = vec3f(16., 7., 26.);
@vertex fn poudre(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Flocon {
  let P = (fract(hasard(i).xyz - n.poudre.xyz) - vec3f(.5, 0., 0.)) * BOITE + vec3f(n.voiture.x, 0., 5.5);
  let phares = n.air.w * eclairage(P);
  return poser(P, n.poudre.w * smoothstep(.2, 1.6, phares) * (1. - smoothstep(18., 31., P.z)), phares, false, v);
}
@fragment fn neiger(f: Flocon) -> @location(0) vec4f {
  let p = floor(f.pos.xy);
  if (p.y >= VUE_H || textureLoad(prof, vec2i(p), 0).r <= f.z.x) { discard; }
  let r = p - f.bouts.xy;
  var a = f.c.a;
  if (f.z.y > 0. && min(r.x, r.y) >= 0. && max(r.x, r.y) <= 1.) {
    // Tout près, ou en pleine lumière, sa tête fait deux pixels de côté.
    if (r.x + r.y > 1.5) { a *= .7; }
  } else {
    let d = f.bouts.zw - f.bouts.xy;
    let long = max(abs(d.x), abs(d.y));
    let s = select(0., dot(r, d * step(vec2f(long), abs(d))) / max(1., long * long * select(1., 2., abs(d.x) == abs(d.y))), long > 0.);
    if (s < 0. || s > 1. || any(abs(floor(d * s + .5) - r) > vec2f(.1))) { discard; }
    a *= 1. - .65 * s;
  }
  return vec4f(f.c.rgb * a, a);
}
