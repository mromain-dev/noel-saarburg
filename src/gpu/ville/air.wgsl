// L'air froid de la ville : la lumière des lampes s'y voit, et la neige tombe dans la profondeur de la rue.
// Tout se compte en cases, depuis l'œil : x à droite, y vers le bas, z droit devant (src/ville/vue.ts).
struct Lumiere {
  place: vec4f,   // depuis l'œil ; w : jusqu'où elle se voit dans l'air
  couleur: vec4f, // avec le vacillement du jeu ; w : sa force dans l'air
  ville: vec4f,   // sur la carte, et sa hauteur ; w : sa douceur, le rayon de son cœur
  reglage: vec4f, // x : son canal dans les ombres (-1 : aucune ombre) ; y : sa force sur les flocons ; z : son rayon ; w : le blanc de leur teinte
}
struct Vue {
  oeil: vec4f,   // sur la carte, sa hauteur, le temps
  regard: vec4f, // devant (x, y), à droite (x, y)
  brume: vec4f,  // où en est la brume, poussée par le vent ; w : le fondu de l'effet
  neige: vec4f,  // le chemin du vent, sa vitesse, la chute ; w : combien de lumières
  lumieres: array<Lumiere, 4>,
}
@group(0) @binding(0) var lin: sampler;
@group(0) @binding(1) var<uniform> V: Vue;
@group(0) @binding(2) var peint: texture_2d<f32>;
@group(0) @binding(3) var fond: texture_2d<f32>;
@group(0) @binding(4) var lueur: texture_2d<f32>;
@group(0) @binding(5) var ombres: texture_2d<f32>;
@group(0) @binding(6) var brume: texture_3d<f32>;
@group(0) @binding(7) var tour: sampler;

const TAILLE = vec2f(224., 152.);
const CENTRE = vec2f(112., 64.);
const FOCALE = 180.;
const TAILLE_DE_LA_CARTE = vec2f(16., 12.);
const TAILLE_DE_LA_BRUME = 3.;

// Ce qu'une lumière voit de ce point de la ville : les murs l'arrêtent.
fn vueDe(canal: i32, lieu: vec2f) -> f32 {
  if (canal < 0) { return 1.; }
  return textureSampleLevel(ombres, lin, lieu / TAILLE_DE_LA_CARTE, 0.)[canal];
}

// Le brouillard du jeu à cette profondeur (`lointain`, src/ville/rendu.ts).
fn lointain(z: f32) -> f32 { return clamp((z - 1.5) / 3., 0., 1.); }

// La lumière que l'air renvoie vers l'œil, le long du regard, jusqu'au premier mur : l'intégrale de l'affaiblissement du jeu
// sur la distance au carré. Les pas se serrent près de la lampe (à angles égaux) : cinq suffisent, sans anneau.
const PAS = 5;
fn dansLAir(l: Lumiere, d: vec3f, loin: f32) -> f32 {
  let rayon2 = l.place.w * l.place.w;
  let long = length(d);
  let u = d / long;
  let milieu = dot(l.place.xyz, u);
  let ecart2 = dot(l.place.xyz, l.place.xyz) - milieu * milieu;
  if (ecart2 >= rayon2) { return 0.; }
  let demi = sqrt(rayon2 - ecart2);
  let de = max(milieu - demi, 0.);
  let a = min(milieu + demi, loin * long);
  if (a <= de) { return 0.; }
  let coeur = sqrt(ecart2 + l.ville.w * l.ville.w);
  let debut = atan((de - milieu) / coeur);
  let fin = atan((a - milieu) / coeur);
  let canal = i32(l.reglage.x);
  var s = 0.;
  for (var k = 0; k < PAS; k++) {
    let t = coeur * tan(mix(debut, fin, (f32(k) + .5) / f32(PAS)));
    let p = u * (milieu + t);
    let lieu = V.oeil.xy + p.z * V.regard.xy + p.x * V.regard.zw;
    let grain = textureSampleLevel(brume, tour, (vec3f(lieu, V.oeil.z - p.y) - V.brume.xyz) / TAILLE_DE_LA_BRUME, 0.).r;
    let reste = max(1. - (ecart2 + t * t) / rayon2, 0.);
    s += reste * reste * (.45 + 1.1 * grain) * vueDe(canal, lieu);
  }
  return s * (fin - debut) / (f32(PAS) * coeur);
}

// La force du halo, et ce qu'on retire de sa traîne.
const HALO = 2.1;
const TRAINE = .045;

// Ce qui brille seul, sur du noir : de quoi faire la lueur.
@fragment fn brillance(i: Plein) -> @location(0) vec4f {
  let p = vec2i(i.pos.xy);
  let z = textureLoad(fond, p, 0).r;
  if (z >= 0.) { return vec4f(0., 0., 0., 1.); }
  return vec4f(textureLoad(peint, p, 0).rgb * (1. - .7 * lointain(-z)), 1.);
}

// L'image peinte, sa lueur, et l'air éclairé par-dessus. Rien ne dépasse le blanc : chaque lumière prend sa part de ce qui reste.
@fragment fn air(i: Plein) -> @location(0) vec4f {
  let p = vec2i(i.pos.xy);
  let c = textureLoad(peint, p, 0).rgb;
  let z = textureLoad(fond, p, 0).r;
  var l = vec3f(0.);
  let d = vec3f((i.pos.xy - CENTRE) / FOCALE, 1.);
  for (var k = 0; k < i32(V.neige.w); k++) {
    let lampe = V.lumieres[k];
    l += lampe.couleur.rgb * lampe.couleur.w * dansLAir(lampe, d, abs(z));
  }
  l *= V.brume.w;
  if (z >= 0.) {
    // Le halo de ce qui brille : un anneau de quatre pixels au plus (la traîne de la lueur est coupée), qui s'efface
    // au milieu d'une fenêtre pour laisser ses croisillons.
    let h = textureSampleLevel(lueur, lin, i.uv, 0.).rgb / 2.;
    let fort = max(h.r, max(h.g, h.b));
    let vide = 1. - min(fort, 1.);
    l += h * vide * vide * HALO * max(fort - TRAINE, 0.) / max(fort, .001);
  }
  return vec4f(1. - (1. - c) * (1. - min(l, vec3f(.95))), 1.);
}

// ---------- La neige ----------

// Deux nuées, chacune dans une boîte qui suit l'œil et boucle : les flocons, eux, restent à leur place dans la ville.
const PROCHES = 1500u;
const HAUT = 2.4;

struct Flocon {
  @builtin(position) pos: vec4f,
  @location(0) @interpolate(flat) teinte: vec4f,
  @location(1) @interpolate(flat) tete: vec2f,
  // La profondeur, la taille, la longueur du trait (son signe : de quel côté), sa pente.
  @location(2) @interpolate(flat) forme: vec4f,
}
const CACHE = vec4f(0., 0., 2., 1.);

@vertex fn flocon(@builtin(vertex_index) coin: u32, @builtin(instance_index) rang: u32) -> Flocon {
  var o: Flocon;
  o.pos = CACHE;
  let proche = rang < PROCHES;
  let cote = select(10., 4., proche);
  let a = hasard(rang);
  let b = hasard(rang + 65536u);
  // Où il est dans la ville : poussé par le vent, chacun à sa façon, il se balance et il tombe.
  let balance = .03 * vec2f(sin(V.oeil.w * (.7 + 1.1 * b.x) + TAU * b.y), cos(V.oeil.w * (.6 + b.z) + TAU * b.x));
  let ici = a.xy * cote + V.neige.x * (.85 + .3 * b.z) * vec2f(.94, .34) + balance - V.oeil.xy;
  let depuis = (fract(ici / cote + .5) - .5) * cote;
  let h = HAUT * fract(a.z - V.neige.z * (.75 + .5 * b.w) / HAUT);
  let z = dot(depuis, V.regard.xy);
  let x = dot(depuis, V.regard.zw);
  let bout = .5 * cote;
  if (z < .28 || z > bout) { return o; }
  let ecran = floor(CENTRE + FOCALE * vec2f(x, V.oeil.z - h) / z);
  if (any(ecran < vec2f(-8.)) || any(ecran > TAILLE + 8.)) { return o; }
  // De loin, un point pâle ; de près, un flocon de deux ou trois pixels, qui file en trait dans la rafale.
  let taille = clamp(round((1.5 + b.x) / z), 1., 3.);
  let vitesse = V.neige.y * dot(vec2f(.94, .34), V.regard.zw) * FOCALE / z;
  let file = select(0., clamp(round((abs(vitesse) - 22.) / 20.), 0., 4.), z < 2.4);
  let sens = sign(vitesse);
  let pente = clamp(.26 * FOCALE / z / max(abs(vitesse), 1.), 0., 1.);
  let c = vec2f(f32(coin & 1u), f32(coin >> 1u));
  // La boîte du flocon et de son trait, derrière lui et au-dessus.
  let de = vec2f(select(0., -file, sens > 0.), -ceil(file * pente));
  let a2 = vec2f(taille + select(0., file, sens < 0.), taille);
  let p = (ecran + mix(de, a2, c)) / TAILLE * 2. - 1.;
  o.pos = vec4f(p.x, -p.y, 0., 1.);
  o.tete = ecran;
  o.forme = vec4f(z, taille, file * sens, pente);

  // Sa lumière : la nuit bleue, la lune s'il la voit, et l'or des lampes qu'il traverse.
  let lieu = V.oeil.xy + depuis;
  let lune = vueDe(3, lieu + vec2f(-.8029, .5961) * -h * .822);
  let pres = 1. - smoothstep(.6, 4.2, z);
  var teinte = mix(vec3f(.46, .54, .82), vec3f(.86, .9, 1.), pres) * (.84 + .16 * lune);
  // Près d'une lampe, il s'allume en or ; dans la lanterne de Peter, il reste blanc, à peine plus chaud.
  var or = vec4f(0.);
  for (var k = 0; k < i32(V.neige.w); k++) {
    let l = V.lumieres[k];
    let vers = l.ville.xyz - vec3f(lieu, h);
    let reste = max(1. - dot(vers, vers) / (l.reglage.z * l.reglage.z), 0.);
    if (reste <= 0.) { continue; }
    let force = l.couleur.r * l.reglage.y * reste * reste * vueDe(i32(l.reglage.x), lieu);
    or += force * vec4f(mix(vec3f(1., .87, .56), vec3f(1., .95, .86), l.reglage.w), 1.);
  }
  let allume = 1. - exp(-2.2 * or.a);
  teinte = mix(teinte, or.rgb / max(or.a, .001), allume);
  let presence = mix(mix(.6, 1., smoothstep(0., .5, pres)) * (.65 + .35 * a.w), 1., allume) * (1. - smoothstep(.8 * bout, bout, z)) * smoothstep(.28, .4, z);
  o.teinte = vec4f(teinte, presence * step(b.y, V.brume.w));
  return o;
}

@fragment fn neige(f: Flocon) -> @location(0) vec4f {
  let p = floor(f.pos.xy);
  // Derrière un mur, un passant, le sol : caché.
  if (abs(textureLoad(fond, vec2i(p), 0).r) < f.forme.x) { discard; }
  let q = p - f.tete;
  let t = f.forme.y;
  var a = 0.;
  if (all(q >= vec2f(0.)) && all(q < vec2f(t))) {
    // Le coin d'un gros flocon est plus pâle : il s'arrondit.
    let bord = step(q, vec2f(0.)) + step(vec2f(t - 1.), q);
    a = select(1., .4, t > 2. && bord.x * bord.y > 0.);
    if (t == 2. && q.x + q.y == 2.) { a = .6; }
  } else {
    let recul = select(q.x - t + 1., -q.x, f.forme.z > 0.);
    if (recul > 0. && abs(f.forme.z) >= recul && q.y == -floor(recul * f.forme.w)) { a = .85 * (1. - recul / (abs(f.forme.z) + 1.)); }
  }
  a *= f.teinte.a;
  return vec4f(f.teinte.rgb * a, a);
}
