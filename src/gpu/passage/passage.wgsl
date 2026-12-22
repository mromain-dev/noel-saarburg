// La disquette du passage : un objet éclairé (« objet »), sa poussière d'or (« grain »), puis l'image posée sur la nuit (« composer »).
struct Cadre {
  pose: mat4x4f,
  axes: mat3x3f,
  // Le centre de la disquette dans l'espace ; ce que l'enfant a déjà tracé.
  centre: vec4f,
  // Le coin de la fenêtre ; la ligne de la fente (rien dessous) ; le pas du rituel.
  fenetre: vec4f,
  // La disquette à l'écran : gauche, haut, droite, bas.
  boite: vec4f,
  // Le halo, la lueur de la fente, ce qui reste dans le noir, les secondes.
  lumiere: vec4f,
  // La pointe du crayon ; l'ombre de la main.
  main: vec4f,
  // Les quatre coins de la disquette à l'écran.
  coins: array<vec4f, 2>,
}
@group(0) @binding(0) var<uniform> U: Cadre;
@group(0) @binding(1) var dessin: texture_2d<f32>;
@group(0) @binding(2) var objetFin: texture_2d<f32>;
@group(0) @binding(3) var lin: sampler;

const ECRAN = vec2f(456., 256.);
const COTE = 112.;
const FINESSE = 4.;
const OEIL = vec3f(228., 88., -260.);
// La fente du lecteur : gauche, haut, droite, bas (LECTEUR, src/passage/rendu.ts).
const FENTE = vec4f(191., 199., 265., 202.);
const OR = vec3f(1., .72, .40);
// Les teintes de l'image peinte (C, src/passage/rendu.ts) : le métal, le creux du volet, les trous.
const METAL = vec3f(.80, .83, .88);
const SOMBRE = vec3f(.086, .157, .376);
const TROU = vec3f(.055, .055, .085);
// Le volet et sa glissière, le même devant et derrière : le centre, les demi-côtés.
const VOLET = vec2f(27., 11.);
const DEMI_VOLET = vec2f(13., 10.);
const DEMI_CREUX = vec2f(17., 10.);

fn boite(p: vec2f, c: vec2f, demi: vec2f, r: f32) -> f32 {
  let q = abs(p - c) - demi + r;
  return length(max(q, vec2f(0.))) + min(max(q.x, q.y), 0.) - r;
}
// La distance à la disquette, telle qu'elle est tournée (0 dedans).
fn loinDElle(p: vec2f) -> f32 {
  var c = array<vec2f, 4>(U.coins[0].xy, U.coins[0].zw, U.coins[1].xy, U.coins[1].zw);
  // Rien ne brille sous la fente.
  for (var k = 0; k < 4; k++) { c[k].y = min(c[k].y, U.boite.w); }
  var d = 1e9;
  var dedans = 0.;
  for (var k = 0; k < 4; k++) {
    let a = c[k];
    let e = c[(k + 1) & 3] - a;
    let q = p - a;
    let r = q - e * saturate(dot(q, e) / max(dot(e, e), .001));
    d = min(d, dot(r, r));
    dedans += sign(e.x * q.y - e.y * q.x);
  }
  return select(sqrt(d), 0., abs(dedans) > 3.5);
}
// Une marche au bord d'une forme : la normale penche vers l'extérieur (« haut » positif) ou vers l'intérieur (un creux).
fn marche(p: vec2f, c: vec2f, demi: vec2f, haut: f32) -> vec2f {
  let q = p - c;
  let d = abs(q) - demi;
  let versX = d.x > d.y;
  let vers = select(vec2f(0., sign(q.y)), vec2f(sign(q.x), 0.), versX);
  return vers * haut * saturate(1. - abs(max(d.x, d.y) + .5) / .55);
}
fn lineaire(c: vec3f) -> vec3f { return pow(c, vec3f(2.2)); }

struct Objet { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f }
@vertex fn objet(@location(0) p: vec3f, @location(1) n: vec3f) -> Objet { return Objet(U.pose * vec4f(p, 1.), p, n); }

// Ce qui entoure la disquette, vu dans un reflet : la nuit au-dessus, le lecteur tiède dessous, une fenêtre froide, une veilleuse.
fn alentour(r: vec3f, rude: f32) -> vec3f {
  let l = mix(9., 3., rude);
  let ciel = mix(vec3f(.36, .26, .17), vec3f(.13, .17, .33), smoothstep(-.45, .5, -r.y));
  let versLeFroid = (r.x + .33) * l;
  let versLeChaud = (r.x - .30) * l * .8;
  let froide = exp(-versLeFroid * versLeFroid) * vec3f(.75, .86, 1.05);
  let chaude = exp(-versLeChaud * versLeChaud) * vec3f(1.15, .82, .48);
  return ciel + (froide + chaude) * (1. - smoothstep(-.2, 1., r.z)) * mix(1., .55, rude);
}

@fragment fn matiere(i: Objet) -> @location(0) vec4f {
  let p = i.p.xy;
  var n = normalize(i.n);
  // La matière : sa teinte, sa part de métal, sa rudesse.
  var teinte = vec3f(.165, .315, .667);
  var metal = 0.;
  var rude = .42;
  var brosse = vec2f(0.);
  var creux = 1.;
  if (n.z < -.99) {
    // La face avant : le volet dans son creux, sa fenêtre, l'étiquette, les deux trous du bas.
    var g = marche(p, VOLET, DEMI_CREUX, -.7);
    let volet = boite(p, VOLET, DEMI_VOLET, .4);
    let trou = boite(p, vec2f(31.5, 10.5), vec2f(3.5, 6.5), .3);
    let papier = boite(p, vec2f(28., 42.), vec2f(20., 16.), 1.);
    let coche = min(boite(p, vec2f(53., 56.), vec2f(2.), 0.), boite(p, vec2f(5., 56.), vec2f(2.), 0.));
    if (boite(p, VOLET, DEMI_CREUX, 0.) < 0.) { teinte = SOMBRE; }
    if (volet < 0.) {
      teinte = METAL;
      metal = 1.;
      rude = .3;
      // Le métal est brossé, et bombé d'un rien : le reflet y glisse d'un bord à l'autre.
      brosse = vec2f((p.x - 27.) * .016, 0.);
      g = marche(p, VOLET, DEMI_VOLET, .8);
      if (trou < 0.) {
        // Par la fenêtre du volet, le disque, presque noir.
        teinte = TROU * 1.25;
        metal = -1.;
        g = marche(p, vec2f(31.5, 10.5), vec2f(3.5, 6.5), -.9);
        creux = .55 + .45 * (1. - smoothstep(-1.6, 0., trou));
      }
    } else if (papier < 0.) {
      teinte = vec3f(.949, .925, .855);
      rude = 1.;
      metal = -1.;
      // Les lignes du papier, puis ce que l'enfant a déjà tracé.
      let ligne = fract((p.y - 34.) / 6.) * 6.;
      if (ligne < 1. && p.y > 34. && p.y < 53. && p.x > 10. && p.x < 46.5) { teinte = vec3f(.769, .800, .910); }
      let grain = .84 + .16 * hasard(u32(p.x * 4.) * 517u + u32(p.y * 4.) * 7919u).x;
      // Vue presque par la tranche, l'étiquette tient en deux lignes : le trait s'épaissit vers nous, pour qu'on voie l'enfant dessiner.
      let oblique = 5. * (1. - smoothstep(.06, .35, abs(dot(U.axes[2], normalize(OEIL - U.centre.xyz)))));
      var encre = vec4f(0.);
      for (var k = -2.; k <= 2.; k += 1.) {
        if (k != 0. && oblique == 0.) { continue; }
        let q = vec2i(floor((p + vec2f(0., k * oblique) - vec2f(8., 26.)) * 4.));
        if (any(q < vec2i(0)) || any(q >= vec2i(textureDimensions(dessin)))) { continue; }
        let t = textureLoad(dessin, q, 0);
        if (t.r > 0. && t.r <= U.centre.w && encre.a < 1.) { encre = vec4f(select(vec3f(.227, .220, .431), vec3f(.878, .290, .227), t.g > .002), 1.); }
        if (t.b > 0. && t.b <= U.centre.w) { encre = vec4f(.980, .769, .157, 2.); }
      }
      teinte = mix(teinte, encre.rgb, grain * min(encre.a, 1.));
      g = marche(p, vec2f(28., 42.), vec2f(20., 16.), .25);
    } else {
      if (papier < 1.) { creux = .72; }
      if (coche < 0.) {
        teinte = TROU;
        metal = -1.;
      }
      g += marche(p, vec2f(53., 56.), vec2f(2.), -.8) + marche(p, vec2f(5., 56.), vec2f(2.), -.8);
    }
    n = normalize(vec3f(g + brosse, -1.));
  } else if (n.z > .99) {
    // Le dos : le volet, le moyeu de métal dans son creux, son trou carré.
    var g = marche(p, VOLET, DEMI_CREUX, -.7);
    if (boite(p, VOLET, DEMI_CREUX, 0.) < 0.) { teinte = SOMBRE; }
    let q = p - vec2f(29., 38.);
    let r = length(q);
    if (boite(p, VOLET, DEMI_VOLET, .4) < 0.) {
      teinte = METAL;
      metal = 1.;
      rude = .3;
      brosse = vec2f((p.x - 27.) * .016, 0.);
      g = marche(p, VOLET, DEMI_VOLET, .8);
    } else if (r < 9.2) {
      g = q / max(r, .1) * select(0., -.7, r > 8.2);
      creux = .6;
      if (r < 8.2) {
        teinte = METAL;
        metal = 1.;
        rude = .34;
        creux = 1.;
        // Tourné au tour : le reflet fait le tour du moyeu en deux ailes.
        g = q / max(r, .1) * (.10 + .5 * smoothstep(7.2, 8.2, r));
        if (max(abs(q.x), abs(q.y)) < 2. || boite(q, vec2f(4.6, 0.), vec2f(1., 1.6), 0.) < 0.) {
          teinte = TROU;
          metal = -1.;
        }
      }
    }
    n = normalize(vec3f(g + brosse, 1.));
  } else if (n.y < -.5 && abs(p.x - 27.) < 13.) {
    // Le volet passe par-dessus la tranche du haut.
    teinte = METAL;
    metal = 1.;
    rude = .3;
  } else if (abs(i.p.z - 1.5) < .22) {
    // Les deux coques se joignent au milieu de la tranche.
    creux = .55;
  } else if (abs(n.z) < .05) {
    creux = .8;
  } else {
    // L'arête arrondie, plus claire : c'est elle qui dessine la forme, comme le filet clair de l'image peinte.
    teinte = mix(teinte, vec3f(.38, .54, .88), .7 * (1. - smoothstep(.8, .99, abs(n.z))));
  }

  let ici = U.axes * (i.p - vec3f(29., 31., 1.5)) + U.centre.xyz;
  let N = normalize(U.axes * n);
  let V = normalize(OEIL - ici);
  let R = reflect(-V, N);
  let face = saturate(dot(N, V));

  // La nuit, d'en haut à gauche, comme dans l'image peinte ; une veilleuse tiède devant, à droite ; un fond de ciel.
  let L1 = vec3f(-.300, -.699, -.649);
  let versElle = vec3f(318., 196., -84.) - ici;
  let L2 = normalize(versElle);
  let pres = 1.9 / (1. + dot(versElle, versElle) / 16000.);
  let doux = select(0., .25, metal < 0.);
  let d1 = saturate((dot(N, L1) + doux) / (1. + doux));
  let d2 = saturate((dot(N, L2) + .3) / 1.3);
  let chaleur = .35 + .65 * U.lumiere.x / .55;
  // La lueur de la fente monte sur la disquette, et s'y accroche par le bas.
  let monte = U.lumiere.y * exp(-max(FENTE.y - ici.y, 0.) / mix(9., 20., U.lumiere.y)) * (.45 + .55 * saturate(N.y * .7 - N.z));
  var lumiere = vec3f(.085, .10, .17) * (1. - .35 * N.y);
  lumiere += d1 * vec3f(.42, .50, .68) * (1. - dot(ici.xy - U.centre.xy, vec2f(.45, .55)) / 80.);
  lumiere += d2 * vec3f(.44, .30, .13) * chaleur * pres;
  // Elle est tiède : un peu de sa propre chaleur, davantage sur le papier.
  lumiere += U.lumiere.x * vec3f(.24, .17, .08) * select(1., 1.6, metal < 0.);
  lumiere += monte * vec3f(1.05, .68, .28);

  // Le papier boit la lumière froide, et garde la chaude.
  if (metal < 0.) { lumiere *= vec3f(1.12, 1.07, .99); }

  let c0 = lineaire(teinte);
  var c = c0 * lumiere * creux;
  if (metal > .5) {
    c = c0 * alentour(R, rude) * creux * (.72 + .28 * chaleur) + c0 * monte * vec3f(1.1, .62, .25);
  } else if (metal > -.5) {
    // Le plastique renvoie un peu la nuit, davantage en biais.
    let f = .022 + .45 * pow(1. - face, 4.);
    c += alentour(R, rude) * f * creux;
    let h = pow(saturate(dot(N, normalize(L1 + V))), 46.);
    c += h * vec3f(.24, .28, .36) * creux;
  }
  // L'ombre de la main de l'enfant, tant qu'elle dessine.
  let e = (i.pos.xy / FINESSE + U.fenetre.xy - U.main.xy - vec2f(-11., 2.)) / vec2f(15., 5.);
  c *= 1. - .5 * U.main.z * exp(-dot(e, e));
  return vec4f(pow(max(plier(c), vec3f(0.)), vec3f(1. / 2.2)), 1.);
}

struct Grain { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) c: vec4f }
@vertex fn grain(@builtin(vertex_index) k: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> Grain {
  // Les grains de l'attente renaissent sans fin, et montent dans la chaleur ; les autres ne vivent qu'une fois.
  let veille = b.w > 1.5;
  var age = U.fenetre.w - a.z;
  if (veille && age > 0.) { age = age % b.z; }
  let u = age / b.z;
  let vit = f32(age >= 0. && u < 1. && U.fenetre.w >= 0.);
  // L'élan s'use, puis le grain descend en se balançant.
  let glisse = (1. - exp(-age * .09)) / .09;
  let flocon = select(b.w, 0., veille);
  let balance = sin(age * .07 + a.w * TAU) * 3.2 * u;
  let chute = select(age * mix(.10, .17, flocon) * u * 1.6 + age * .03, 0., veille);
  let place = select(a.xy + b.xy * glisse, a.xy + b.xy * age, veille) + vec2f(balance, chute);
  // Des grains d'un pixel ; quelques-uns, tout jeunes, de deux.
  let cote = select(1., 2., fract(a.w * 7.) > .82 && u < .35 && !veille);
  let coin = floor(place) + vec2f(f32(k & 1u), f32((k >> 1u) & 1u)) * cote;
  let scintille = .72 + .28 * sin(age * (.35 + .3 * fract(a.w * 13.)) + a.w * 40.);
  let vie = select(smoothstep(0., .06, u) * (1. - u) * (1. - u * .4), 1.3 * U.lumiere.x * sin(u * 3.14159), veille);
  let force = vit * vie * mix(scintille, .8, flocon) * U.lumiere.z;
  let or = mix(vec3f(1., .93, .74), vec3f(1., .70, .26), saturate(u * 2.6));
  let teinte = mix(or, mix(vec3f(1., .93, .84), vec3f(.62, .68, .92), saturate(u * 1.7)), flocon);
  // Pas né, ou déjà fondu : hors de l'écran.
  let ndc = select(vec2f(-9.), coin / ECRAN * vec2f(2., -2.) + vec2f(-1., 1.), vit > 0.);
  return Grain(vec4f(ndc, 0., 1.), vec4f(teinte * force, force));
}
@fragment fn poudre(i: Grain) -> @location(0) vec4f { return i.c; }

// Le carré où tout se joue : autour de la disquette et de la fente. Le reste de l'écran ne coûte rien.
const PORTEE = 62.;
@vertex fn cadre(@builtin(vertex_index) k: u32) -> @builtin(position) vec4f {
  let u = vec2f(f32(k & 1u), f32((k >> 1u) & 1u));
  let a = max(min(U.boite.xy, FENTE.xy) - PORTEE, vec2f(0.));
  let b = min(max(U.boite.zw, FENTE.zw) + PORTEE, ECRAN);
  return vec4f(mix(a, b, u) / ECRAN * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.);
}
@fragment fn composer(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = pos.xy;
  // Le halo : une chaleur qui s'éteint en douceur, sans bord.
  let d = loinDElle(p);
  let k = saturate(1. - d / PORTEE);
  let halo = U.lumiere.x * k * k * (.20 * k + .16 * exp(-d / 9.));
  // La fente : la même chaleur, qui monte plus qu'elle ne descend.
  let q = p - vec2f((FENTE.x + FENTE.z) * .5, FENTE.y + 1.5);
  let bout = max(abs(q.x) - 33., 0.);
  let v = select(q.y * 2.6, -q.y, q.y < 0.);
  let r = length(vec2f(bout * 1.3, v));
  let dansLaFente = all(p > FENTE.xy) && all(p < FENTE.zw);
  let fk = saturate(1. - r / PORTEE);
  let fente = U.lumiere.y * (fk * fk * (.12 * fk + .26 * exp(-r / 8.)) + select(0., .60 * (1. - .55 * q.x * q.x / 1369.) * (1. + .14 * q.y), dansLaFente));
  // Un grain imperceptible : le dégradé reste lisse.
  let lisse = (fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))) - .5) / 255.;
  let chaud = halo * OR + fente * vec3f(1., .69, .34);
  let clair = max(chaud + lisse * step(.002, halo + fente), vec3f(0.));
  var c = vec4f(clair, max(clair.r, max(clair.g, clair.b)));

  // La disquette : seize points par pixel, et un bord franc, comme le pixel art.
  let uv = (p - U.fenetre.xy) / COTE;
  if (all(uv > vec2f(0.)) && all(uv < vec2f(1.)) && p.y < U.fenetre.z) {
    let o = 1. / (COTE * FINESSE);
    let s = (textureSampleLevel(objetFin, lin, uv + vec2f(-o, -o), 0.) + textureSampleLevel(objetFin, lin, uv + vec2f(o, -o), 0.)
      + textureSampleLevel(objetFin, lin, uv + vec2f(-o, o), 0.) + textureSampleLevel(objetFin, lin, uv + vec2f(o, o), 0.)) * .25;
    if (s.a >= .5) { c = vec4f(s.rgb / s.a, 1.); }
  }
  return vec4f(c.rgb * U.lumiere.z, c.a);
}
