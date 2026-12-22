// Ce que tous les shaders partagent : le cadre (une image), le bruit, le champ de distance du logo, le chrome.
struct Cadre {
  cam: vec4f,                // la caméra ; w : le temps
  droite: vec4f,             // sa base ; w : la tangente du demi-angle
  haut: vec4f,
  avant: vec4f,              // w : la durée de l'image
  pdroite: vec4f,            // la base de l'image d'avant
  phaut: vec4f,
  pavant: vec4f,
  taille: vec4f,             // la scène en pixels, puis son inverse
  vol: vec4f,                // chemin des étoiles, vitesse, saut (0 à 1), chemin de la nébuleuse
  soleil: vec4f,             // sa place ; w : sa force
  eclat: vec4f,              // temps depuis l'éclat, rayon de l'onde, éclair, neige posée
  reglage: vec4f,            // numéro de l'image, blanc le plus fort de l'écran, force de la barrière, balayage du reflet
  divers: vec4f,             // flou de vitesse, exposition, neige qui tombe, taille d'un point d'étoile
  chocs: array<vec4f, 6>,    // place x, y ; âge ; force
  jets: array<vec4f, 4>,     // premier grain, nombre, lettre, énergie
}
struct Lettre { a: vec4f, b: vec4f, c: vec4f, d: vec4f } // trois lignes de matrice ; d : chaleur, arrivée, frappe

@group(0) @binding(0) var<uniform> U: Cadre;
@group(0) @binding(1) var lin: sampler;
@group(0) @binding(2) var rep: sampler;
@group(0) @binding(3) var bruit: texture_3d<f32>;
@group(0) @binding(4) var champ: texture_2d<f32>;
@group(0) @binding(5) var env: texture_cube<f32>;
@group(0) @binding(6) var<storage, read> lettres: array<Lettre>;
@group(0) @binding(7) var onde: texture_2d<f32>;

const TAU = 6.2831853;
const DEMI = vec2f(3.4, 2.408);
const EPAIS = .17;

fn melange(x: u32) -> u32 {
  var s = x * 747796405u + 2891336453u;
  s = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (s >> 22u) ^ s;
}
fn hasard(i: u32) -> vec4f {
  let a = melange(i);
  let b = melange(a);
  let c = melange(b);
  return vec4f(vec4u(a, b, c, melange(c)) >> vec4u(8u)) / 16777216.;
}
fn projeter(p: vec3f) -> vec4f {
  let q = p - U.cam.xyz;
  return vec4f(dot(q, U.droite.xyz) / U.droite.w, dot(q, U.haut.xyz) / U.haut.w, .05, dot(q, U.avant.xyz));
}
fn rayon(uv: vec2f) -> vec3f {
  let n = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
  return normalize(U.avant.xyz + U.droite.xyz * n.x * U.droite.w + U.haut.xyz * n.y * U.haut.w);
}
// La distance au logo, en trois dimensions ; une lettre pas encore arrivée ne compte pas.
fn logo(p: vec3f) -> f32 {
  let hors = max(abs(p.xy) - DEMI, vec2f(0.));
  let uv = p.xy / DEMI * .5 + .5;
  let s = textureSampleLevel(champ, lin, uv, 0.).r + length(hors);
  let qui = textureLoad(champ, vec2i(clamp(uv, vec2f(0.), vec2f(.999)) * vec2f(384., 272.)), 0).g;
  if (lettres[u32(qui + .5)].d.y < .5) { return .3; }
  let w = vec2f(s, abs(p.z) - EPAIS);
  return min(max(w.x, w.y), 0.) + length(max(w, vec2f(0.)));
}
fn pente(p: vec3f) -> vec3f {
  let e = vec2f(.02, 0.);
  let s = logo(p);
  return normalize(vec3f(logo(p + e.xyy), logo(p + e.yxy), logo(p + e.yyx)) - s + vec3f(0., 1e-5, 0.));
}
// Le chrome des années quatre-vingt : ciel bleu, horizon blanc, cuivre ; et deux boîtes à lumière de studio.
fn chrome(d: vec3f) -> vec3f {
  let y = d.y + .03 * sin(d.x * 7. + 1.) + .018 * sin(d.x * 17.);
  let haut = saturate(y);
  let bas = saturate(-y);
//[pixel
  let ciel = mix(vec3f(.34, .74, 1.25), vec3f(.003, .10, .85), pow(haut, .5)) + vec3f(1.5, 1.45, 1.35) * exp(-haut * 13.);
  let sol = mix(vec3f(.07, .010, .002), vec3f(1.15, .27, .015), smoothstep(0., .38, bas)) + vec3f(.9, .62, .28) * smoothstep(.42, .95, bas);
//]
//[lisse
  let ciel = mix(vec3f(.50, .82, 1.15), vec3f(.012, .07, .50), pow(haut, .55)) + vec3f(1.5, 1.45, 1.35) * exp(-haut * 13.);
  let sol = mix(vec3f(.05, .012, .006), vec3f(1.0, .36, .075), smoothstep(0., .42, bas)) + vec3f(.9, .66, .36) * smoothstep(.42, .95, bas);
//]
  var c = mix(sol, ciel, smoothstep(-.012, .012, y));
  c += vec3f(1.8, 1.9, 2.1) * smoothstep(.10, .04, abs(d.x * .75 + d.y * .5 - .62)) * smoothstep(0., .3, d.z + .3);
  c += vec3f(1.6, 1.2, .8) * smoothstep(.06, .02, abs(d.x * .8 - d.y * .35 + .74));
  // Le reflet qui balaie le logo de temps en temps.
  c += vec3f(5., 5.4, 6.) * smoothstep(.09, .0, abs(d.x + d.y * .45 - U.reglage.w));
  return c;
}
