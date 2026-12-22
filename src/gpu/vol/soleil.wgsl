// Le soleil du matin, à la fin du vol. Tout est en pixels du jeu, dans les couleurs de l'écran, comme l'image peinte.
struct Cadre {
  soleil: vec4f,   // x, y, la lumière du matin (0 à 1), l'élan de la fin (0 à 1)
  temps: vec4f,    // les secondes, le chemin du décor, le blanc de toute l'image, le rayon du blanc autour du soleil
  navette: vec4f,  // x, y (son milieu), sa taille, sa largeur de trois quarts
  pose: vec4f,     // largeur et hauteur de son image, son éclat, 1 si elle se dessine ici (l'envolée)
  divers: vec4f,   // 1 : moins de mouvement ; les pas depuis la fin du ciel ; le premier point du fil ; l'angle de la navette
}
@group(0) @binding(0) var<uniform> C: Cadre;
@group(0) @binding(1) var lin: sampler;
@group(0) @binding(2) var rep: sampler;
@group(0) @binding(3) var image: texture_2d<f32>;
@group(0) @binding(4) var bruits: texture_2d<f32>;
@group(0) @binding(5) var t: texture_2d<f32>;
@group(0) @binding(6) var navette: texture_2d<f32>;
@group(0) @binding(7) var<storage, read> fil: array<vec4f>;

const TAILLE = vec2f(456., 256.);
const OR = vec3f(1., .76, .40);
const MIEL = vec3f(1., .84, .58);
// Le blanc de la fin, #fff8ec : celui de l’image peinte.
const BLANC = vec3f(1., .9725, .9255);

// La sorte d'un pixel (SORTES, src/evasion/vol/rendu.ts) : 0 le ciel, 1 les nuées, 2 en l'air, 3 à 6 la mer de nuages et ce qui en sort, 7 la navette.
fn sorte(a: f32) -> i32 { return i32(a * 255. + .5); }

// ——— Le bruit, peint une fois : quatre bruits doux qui se répètent, un par couleur ———

fn noeud(p: vec2i, tours: i32, graine: u32) -> f32 {
  let q = vec2u((p % tours + tours) % tours);
  return f32(melange(q.x + melange(q.y + melange(graine))) >> 8u) / 16777216.;
}
fn octave(p: vec2f, tours: i32, graine: u32) -> f32 {
  let q = p * f32(tours);
  let i = vec2i(floor(q));
  let f = fract(q);
  let u = f * f * (3. - 2. * f);
  return mix(mix(noeud(i, tours, graine), noeud(i + vec2i(1, 0), tours, graine), u.x), mix(noeud(i + vec2i(0, 1), tours, graine), noeud(i + 1, tours, graine), u.x), u.y);
}
fn nuage(p: vec2f, tours: i32, graine: u32) -> f32 {
  var r = 0.;
  var a = .5;
  for (var k = 0; k < 5; k++) {
    r += a * octave(p, tours << u32(k), graine + u32(k));
    a *= .5;
  }
  return saturate((r - .28) * 2.2);
}
@fragment fn bruiter(i: Plein) -> @location(0) vec4f {
  return vec4f(nuage(i.uv, 4, 11u), nuage(i.uv, 4, 23u), nuage(i.uv, 8, 37u), nuage(i.uv, 8, 53u));
}

// ——— La lumière qui part du soleil, à demi-taille ———

// Ce qui brille : le soleil et le ciel autour de lui, là où rien ne les cache.
@fragment fn source(i: Plein) -> @location(0) vec4f {
  let p = vec2i(i.pos.xy) * 2;
  var ouvert = 0.;
  for (var k = 0; k < 4; k++) {
    let s = sorte(textureLoad(image, p + vec2i(k & 1, k >> 1), 0).a);
    ouvert += select(select(0., .4, s == 1), 1., s == 0) * .25;
  }
  let q = i.pos.xy * 2.;
  // La navette qui s'en va n'est plus dans l'image : son ombre se fait ici.
  let n = (q - C.navette.xy) / (C.navette.z * vec2f(23. * C.navette.w, 6.));
  ouvert *= 1. - C.pose.w * smoothstep(1.3, .7, length(n));
  let v = q - C.soleil.xy;
  let r = length(v);
  // Des voiles très fins passent devant lui : les rayons naissent entre eux. Leur ombre ne dépend que de la direction ; elle tourne sans se presser.
  let sens = v / max(r, 1.);
  let lent = C.temps.x * .004;
  let voile = textureSampleLevel(bruits, rep, sens * .30 + vec2f(lent, .2), 0.).r * .6 + textureSampleLevel(bruits, rep, sens * .52 - vec2f(.1, lent * 1.6), 0.).b * .4;
  let feu = smoothstep(15., 8., r) + exp(-r / 22.) * .8 + exp(-r / 75.) * .3;
  return vec4f(ouvert * feu * mix(.12, 1.7, smoothstep(.3, .7, voile)));
}

// Un rayon : la lumière ramassée sur le chemin du soleil. Deux passes de huit pas en font soixante-quatre.
fn vers(uv: vec2f, pas: f32) -> vec4f {
  let d = C.soleil.xy / TAILLE - uv;
  var r = 0.;
  for (var k = 0; k < 8; k++) { r += textureSampleLevel(t, lin, uv + d * (f32(k) * pas), 0.).r; }
  return vec4f(r / 8.);
}
@fragment fn rayonsFins(i: Plein) -> @location(0) vec4f { return vers(i.uv, 1. / 64.); }
@fragment fn rayonsLarges(i: Plein) -> @location(0) vec4f { return vers(i.uv, 1. / 8.); }

// ——— L'image ———

// Le blanc de la fin : partout, et d'abord autour du soleil (partDeBlanc, cadre.ts).
fn blanc(q: vec2f) -> f32 {
  let r = C.temps.w;
  if (r <= 0.) { return C.temps.z; }
  let d = length(q - C.soleil.xy) / r;
  let autour = exp(-d * d);
  return C.temps.z + (1. - C.temps.z) * autour * autour * min(1., r / 40.);
}

// Un banc de brume posé devant un plan de la mer de nuages : son épaisseur, et la lumière qu'il prend par le dessus.
fn banc(q: vec2f, haut: f32, vitesse: f32, large: f32, decale: f32) -> vec2f {
  let p = vec2f((q.x + C.temps.y * vitesse) / large + decale, q.y / (large * .42) - C.temps.x * .004);
  let n = textureSampleLevel(bruits, rep, p, 0.);
  let vers = C.soleil.xy - q;
  let dessus = textureSampleLevel(bruits, rep, p + vers / max(length(vers), 1.) * vec2f(.035, .06), 0.);
  let epais = smoothstep(haut - 6., haut + 16., q.y + (n.r - .5) * 22.) * smoothstep(.3, .85, n.g);
  return vec2f(epais, saturate(.5 + (n.g - dessus.g) * 1.8));
}

// Ajoute de la lumière sans jamais dépasser le blanc, ni rien assombrir.
fn ecran(c: vec3f, l: vec3f) -> vec3f { return c + (1. - c) * saturate(l); }

@fragment fn finir(i: Plein) -> @location(0) vec4f {
  let q = i.pos.xy;
  let p = vec2i(q);
  let ici = textureLoad(image, p, 0);
  let s = sorte(ici.a);
  var c = ici.rgb;
  let v = C.soleil.xy - q;
  let d = length(v);
  let matin = C.soleil.z;
  let elan = C.soleil.w;
  if (s < 8 && matin > 0.) {
    let sens = v / max(d, 1.);
    // Un rayon, même tout près, reste moins clair que le soleil.
    let brut = textureSampleLevel(t, lin, i.uv, 0.).r * matin * (.55 + 1.9 * smoothstep(0., .5, elan));
    let rayon = brut / (1. + brut * .9);
    // Combien le soleil est sorti de la mer de nuages.
    let sorti = matin * matin;
    if (s < 3) {
      // L'air autour du soleil se réchauffe : un voile rose, au loin ; tout près, un anneau de miel ; et le disque, plus clair que tout.
      c = ecran(c, vec3f(1., .62, .42) * ((.42 * exp(-d / 70.) + .16 * exp(-d / 170.)) * matin * (1. + elan * .8)));
      if (s == 0) { c = mix(c, mix(vec3f(1., .90, .66), vec3f(1., .78, .54), smoothstep(12., 48., d)), saturate(exp(-(d - 12.) / 30.)) * .78 * sorti); }
    } else if (s < 7) {
      let pres = exp(-abs(v.x) / 130.);
      // La brume de la mer, entre les plans : du volume, qui dérive avec eux. Rose et mauve comme ses creux, crème où le soleil la touche.
      let creme = mix(vec3f(1., .84, .86), vec3f(1., .92, .76), pres);
      let mauve = vec3f(.84, .68, .90);
      var b = vec2f(0.);
      if (s <= 3) { b = banc(q, 184., .15, 230., .0); c = mix(c, mix(mauve, creme, b.y), b.x * .40 * matin); }
      if (s <= 5) { b = banc(q, 204., .35, 300., .37); c = mix(c, mix(mauve, creme, b.y), b.x * .40 * matin); }
      b = banc(q, 230., .7, 380., .71);
      c = mix(c, mix(mauve, creme, b.y), b.x * .36 * matin);
      // La lumière prend le dessus des bosses, déjà claires dans l'image, et laisse leurs creux.
      let relief = smoothstep(.58, .90, dot(c, vec3f(.3, .5, .2)));
      let loin = q.y - 160.;
      let ecart = v.x / (30. + loin * 1.1);
      let chemin = exp(-ecart * ecart);
      c = mix(c, mix(vec3f(1., .88, .72), vec3f(1., .95, .80), relief), saturate(relief * (chemin * .8 + .25 * pres) * matin * (1. + elan * .5)));
    }
    // Le liseré : le bord tourné vers le soleil, devant ce qui est plus loin que lui.
    if (s > 1) {
      var bord = 0.;
      for (var k = 1; k <= 3; k++) {
        let a = sorte(textureLoad(image, clamp(p + vec2i(round(sens * f32(k))), vec2i(0), vec2i(455, 255)), 0).a);
        if (a < s && a < 8) { bord += .4 / f32(k); }
      }
      c = ecran(c, vec3f(1., .88, .56) * saturate(matin * bord * (.25 + .75 * exp(-d / 120.)) * (1. + elan * .5)));
    }
    // Les rayons, par-dessus tout ce qui est dans l'air.
    c = ecran(c, MIEL * (rayon * select(1., .6, s >= 3 && s < 7)));
    // Près de lui, tout prend sa couleur, sans perdre de clarté : le miel, puis le rose, avant le bleu (du miel au bleu, on passerait par le gris).
    let clarte = max(c.r, max(c.g, c.b));
    c = mix(c, mix(vec3f(1., .88, .64), vec3f(1., .84, .80), smoothstep(22., 80., d)) * min(1., clarte + .10), .62 * sorti * exp(-d / 66.) * select(1., .5, s >= 3 && s < 7));
    if (s == 0) { c = mix(c, vec3f(1., .99, .94), smoothstep(13.5, 11.5, d) * sorti); }
    // La navette qui s'en va porte sa lumière avec elle.
    if (C.pose.w > 0.) {
      let n = length((q - C.navette.xy) / vec2f(1.5, 1.)) / (6. + 26. * C.navette.z);
      c = ecran(c, MIEL * (exp(-n * 2.2) * .5 * C.pose.z));
    }
  }
  let k = blanc(q);
  c = mix(c, BLANC, k);
  // Un grain d'un demi-niveau, toujours le même : les grands dégradés ne font pas de bancs.
  let grain = (hasard(u32(p.x) + u32(p.y) * 456u).xy - .5) * step(0., .999 - k) * min(1., matin * 20.);
  return vec4f(c + (grain.x + grain.y) / 255., 1.);
}

// ——— Le fil de lumière ———

struct Fil { @builtin(position) pos: vec4f, @location(0) bord: f32, @location(1) age: f32, @location(2) ne: f32 }
fn aLEcran(q: vec2f) -> vec4f { return vec4f(q.x / 228. - 1., 1. - q.y / 128., 0., 1.); }

@vertex fn vsFil(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Fil {
  // Chaque morceau prend, à ses deux bouts, la direction du chemin : ils se touchent sans se couvrir.
  let j = k + (i & 1u);
  let ici = fil[j];
  var sens = fil[min(j + 1u, u32(C.divers.y) + 1u)].xy - fil[max(j, u32(C.divers.z) + 1u) - 1u].xy;
  sens = sens / max(length(sens), .001);
  let cote = f32(i >> 1u) * 2. - 1.;
  let large = 1.5 + 5. * ici.z;
  let q = ici.xy + vec2f(-sens.y, sens.x) * cote * large;
  return Fil(aLEcran(q), cote, C.divers.y - ici.w, ici.w);
}
@fragment fn fsFil(i: Fil) -> @location(0) vec4f {
  let r = abs(i.bord);
  let k = blanc(i.pos.xy);
  // Il s'efface par l'arrière, et s'amincit.
  let vie = pow(saturate(1. - i.age / 78.), 1.6);
  let coeur = exp(-r * r * mix(60., 16., vie));
  let a = (coeur * .9 + exp(-r * r * 4.) * (1. - r) * .6) * vie * smoothstep(0., 14., i.ne) * pow(1. - k, 1.5);
  return vec4f(mix(vec3f(1., .80, .42), vec3f(1., .97, .84), coeur * vie) * a, a);
}

// ——— La navette qui s'en va ———

fn tourner(q: vec2f, a: f32) -> vec2f { return vec2f(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)); }
struct Lutin { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn vsNavette(@builtin(vertex_index) i: u32) -> Lutin {
  let coin = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  let q = coin * (C.pose.xy * .5 * C.navette.z * vec2f(C.navette.w, 1.) + 1.);
  return Lutin(aLEcran(C.navette.xy + tourner(q, C.divers.w)), q);
}
@fragment fn fsNavette(i: Lutin) -> @location(0) vec4f {
  // Seize points par pixel : à sa taille, l'image au pixel près ; plus petite, une moyenne sans scintillement.
  let parPixel = 1. / (C.navette.z * vec2f(C.navette.w, 1.));
  let q = i.uv * parPixel + C.pose.xy * .5;
  var c = vec4f(0.);
  for (var k = 0; k < 16; k++) {
    let o = tourner((vec2f(f32(k & 3), f32(k >> 2)) - 1.5) * .25, -C.divers.w);
    let p = q + o * parPixel;
    if (all(p >= vec2f(0.)) && all(p < C.pose.xy)) { c += textureLoad(navette, vec2i(p), 0) / 16.; }
  }
  // Elle devient lumière, sans perdre sa forme.
  let e = C.pose.z;
  let clair = dot(c.rgb, vec3f(.3, .5, .2));
  let teinte = mix(c.rgb, mix(vec3f(.92, .56, .24), vec3f(1., .93, .72), clair / max(c.a, .001)) * c.a, e * .85);
  // Le blanc la prend en dernier : on la suit des yeux jusqu'au bout.
  let fin = smoothstep(84., 120., C.divers.y);
  return vec4f(mix(teinte, BLANC * c.a, fin), c.a);
}

// ——— La poussière d'or ———

struct Poussiere { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) force: f32, @location(2) @interpolate(flat) grosse: f32 }
@vertex fn vsPoussiere(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Poussiere {
  let h = hasard(k + 977u);
  let g = hasard(k + 4099u);
  // Trois distances : les plus proches filent plus vite.
  let pres = g.x * g.x;
  let s = C.temps.x;
  var q = vec2f(h.x * 476. - C.temps.y * mix(.12, .85, pres), h.y * 276. + s * mix(-2.5, 4., g.y));
  q += vec2f(sin(s * .7 + h.z * TAU), cos(s * .9 + h.w * TAU)) * 5.;
  q = fract(q / vec2f(476., 276.)) * vec2f(476., 276.) - 10.;
  q = floor(q) + .5;
  let r = textureSampleLevel(t, lin, q / TAILLE, 0.).r;
  // Elle ne se voit que dans la lumière, et s'allume tour à tour.
  let scintille = mix(pow(.5 + .5 * sin(s * mix(1.2, 3., g.z) + g.w * TAU), 3.), .45, C.divers.x);
  let force = saturate(r * 4.) * scintille * C.soleil.z * (.75 + C.soleil.w) * (1. - blanc(q));
  let coin = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  return Poussiere(aLEcran(q + coin * 1.5), coin * 1.5, saturate(force), step(.55, pres));
}
@fragment fn fsPoussiere(i: Poussiere) -> @location(0) vec4f {
  // Un pixel net ; les plus proches ont quatre petites branches.
  let d = abs(vec2i(round(i.uv)));
  let a = i.force * select(select(0., .3 * i.grosse, d.x + d.y == 1), 1., d.x + d.y == 0);
  return vec4f(vec3f(1., .93, .68) * a, a);
}

// Celles que le fil sème derrière la navette : elles naissent sur lui, l'une après l'autre, et descendent en s'éteignant.
@vertex fn vsEtincelle(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Poussiere {
  let h = hasard(k + 7919u);
  let ne = 4. + f32(k) * 1.6 + h.x * 3.;
  let age = C.divers.y - ne;
  if (age < 0. || age > 60. || ne < C.divers.z + 1.) { return Poussiere(vec4f(2., 2., 0., 1.), vec2f(0.), 0., 0.); }
  let de = fil[u32(ne)];
  let va = (h.yz - vec2f(.75, .42)) * vec2f(.55, .40) * age * (.3 + .7 * de.z);
  let q = floor(de.xy + va + vec2f(0., .0022 * age * age)) + .5;
  let coin = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  let scintille = mix(.45 + .55 * sin(age * .5 + h.w * TAU), .6, C.divers.x);
  return Poussiere(aLEcran(q + coin * 1.5), coin * 1.5, pow(1. - age / 60., 1.5) * scintille * (1. - blanc(q)), step(.6, h.w * de.z + .2));
}
