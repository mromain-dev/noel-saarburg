// Ce qui se dessine dans la scène : les lettres, la neige posée, les étoiles, les grains, les éclats de la barrière.
struct L { @builtin(position) pos: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) l: vec3f, @location(3) nl: vec3f, @location(4) @interpolate(flat) k: u32 }
fn poser(k: u32, p: vec3f) -> vec3f {
  let q = vec4f(p, 1.);
  return vec3f(dot(lettres[k].a, q), dot(lettres[k].b, q), dot(lettres[k].c, q));
}
fn tourner(k: u32, n: vec3f) -> vec3f { return vec3f(dot(lettres[k].a.xyz, n), dot(lettres[k].b.xyz, n), dot(lettres[k].c.xyz, n)); }

// Le métal, au point m, de normale n : ce que tout le chrome du logo réfléchit.
fn lumieres(m: vec3f, r: vec3f, n: vec3f) -> vec3f {
  var c = vec3f(0.);
  for (var i = 0; i < 6; i++) {
    let k = U.chocs[i];
    let f = abs(k.w) * exp(-k.z * 5.);
    if (f < .01) { continue; }
    let v = vec3f(k.xy, .34) - m;
    let d2 = dot(v, v);
    let u = v / sqrt(d2);
    c += select(vec3f(1.2, .6, .15), vec3f(.55, .85, 1.), k.w > 0.) * f * (pow(saturate(dot(r, u)), 24.) * 5. + .35 * saturate(dot(n, u) * .5 + .5)) / (.12 + d2);
  }
  return c;
}
fn trainees(r: vec3f) -> vec3f {
  // Les étoiles qui filent se voient dans le chrome : des traits qui glissent du fond vers nous.
  let a = atan2(r.y, r.x) * 9.;
  let c = floor(a);
  let h = hasard(u32(c + 64.));
  let z = fract(r.z * .35 + h.x - U.vol.x * .02 * (.6 + h.y));
  return mix(vec3f(.4, .7, 1.4), vec3f(1.3, .8, 1.2), h.z) * smoothstep(.5, .1, abs(fract(a) - .5)) * smoothstep(.75, 1., z) * step(.35, h.w) * U.vol.z * 5.;
}
@vertex fn vsLettre(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: f32) -> L {
  let i = u32(k + .5);
  let m = poser(i, p);
  return L(projeter(m), m, tourner(i, n), p, n, i);
}
@fragment fn fsLettre(i: L) -> @location(0) vec4f {
  let e = lettres[i.k].d;
  let v = normalize(U.cam.xyz - i.m);
  let face = smoothstep(.93, .995, abs(i.nl.z));
  let flanc = smoothstep(.45, .1, abs(i.nl.z));
  let biseau = 1. - max(face, flanc);
  // La face est un peu bombée de haut en bas : l'horizon du chrome la traverse, comme sur le logo peint.
  var n = normalize(normalize(i.n) + tourner(i.k, vec3f(i.l.x * .10, i.l.y * .78, 0.)) * face);
  let nv = saturate(dot(n, v));
  let r = reflect(-v, n);
  let apres = smoothstep(-.02, .5, U.eclat.x);
//[lisse
  var c = chrome(r) * mix(.42, 1., apres) + textureSampleLevel(env, lin, r, 0.).rgb * mix(1.9, 1.3, apres) + trainees(r);
//]
//[pixel
  // Le chrome du logo peint d'abord, franc ; la nébuleuse n'y passe qu'en ombre.
  var c = chrome(r) * mix(.62, 1., apres) + textureSampleLevel(env, lin, r, 0.).rgb * mix(1.1, .5, apres) + trainees(r) * .6;
//]
  c += lumieres(i.m, r, n);
  // Le métal : chrome clair devant, or pâle sur le biseau, bleu nuit sur le flanc.
  var f0 = vec3f(.93, .96, 1.) * face + vec3f(1., .87, .66) * biseau * 1.25 + vec3f(.10, .15, .46) * flanc;
  f0 += (1. - f0) * pow(1. - nv, 5.) * .8;
//[lisse
  let voisine = face < .5;
//]
//[pixel
  // Sur un biseau large de deux ou trois pixels, la lettre voisine ne ferait que des pointillés.
  let voisine = flanc > .5;
//]
  if (voisine && e.y > .5) {
    // Un vrai rayon réfléchi, qui avance dans le champ de distance jusqu'à la lettre voisine.
    var p = i.m + n * .03;
    var t = 0.;
    for (var k = 0; k < 9; k++) {
      let d = logo(p + r * t);
      if (d < .006) {
        let q = p + r * t;
        let u = reflect(r, pente(q - r * .02));
        c = chrome(u) * vec3f(.16, .22, .6) + lumieres(q, u, u) * .5;
        break;
      }
      t += max(d, .012);
      if (t > 1.4) { break; }
    }
    c *= mix(.35, 1., saturate(logo(i.m + n * .15) / .15));
  }
  c *= f0;
  // Le soleil passe derrière : un liseré sur les bords.
  let s = normalize(U.soleil.xyz - i.m);
  c += vec3f(1., .72, .5) * U.soleil.w * (pow(saturate(dot(r, s)), 30.) * 2.5 + pow(1. - nv, 4.) * saturate(dot(n, s) + .35) * .9) * (1. - face);
  // La lettre chauffe au choc, puis refroidit.
  let feu = e.x * e.x * (biseau * 1.6 + flanc);
//[pixel
  c *= 1. - .85 * saturate(feu);
//]
  c += mix(vec3f(1., .13, .01), vec3f(1., .62, .25), saturate(e.x * 1.3 - .5)) * feu * 3.;
  // Le givre gagne les bords qui regardent le ciel.
  let g = textureSampleLevel(bruit, rep, i.m * 1.3, 0.);
  let givre = smoothstep(.15, .7, i.n.y + g.w * .5 - .35) * U.eclat.w * (1. - face);
  c = mix(c, vec3f(.62, .78, 1.05) * (.7 + .5 * g.y), givre * .85);
  return vec4f(c, 1.);
}

struct N { @builtin(position) pos: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) q: f32 }
fn epaisseur(p: vec3f, v: f32, permise: f32) -> f32 {
  let b = textureSampleLevel(bruit, rep, p * vec3f(.42, .1, .9), 0.);
  return U.eclat.w * permise * (.035 + .17 * b.y * b.x * 2.) * pow(max(1. - v * v * v * v, 0.), .5);
}
@vertex fn vsNeige(@location(0) p: vec2f, @location(1) t: vec2f, @location(2) n: vec2f, @location(3) k: f32) -> N {
  let i = u32(k + .5);
  let c = vec3f(lettres[i].a.w, lettres[i].b.w, 0.);
  let z = t.x * EPAIS * 1.03;
  let b = c + vec3f(p, z);
  let h = epaisseur(b, t.x, t.y);
  let hx = epaisseur(b + vec3f(.04, 0., 0.), t.x, t.y) - h;
  let hz = epaisseur(b + vec3f(0., 0., .03), min(abs(t.x) + .12, 1.), t.y) - h;
  var q = h;
  var pied = .004;
//[pixel
  // Devant et derrière, la neige déborde d'un pixel sur le métal : sinon le contour se voit par la fente.
  q = epaisseur(b, 0., t.y);
  pied += min(q, .035) * step(.99, abs(t.x));
//]
  let m = poser(i, vec3f(p + normalize(n + vec2f(0., .9)) * h - n * pied, z));
  return N(projeter(m), m, normalize(vec3f(n.x * .7 - hx * 14., n.y * .6 + .25, -hz * 14. * sign(t.x + .001) + t.x * .5)), q);
}
@fragment fn fsNeige(i: N) -> @location(0) vec4f {
  if (i.q < .004) { discard; }
  let n = normalize(i.n);
  let v = normalize(U.cam.xyz - i.m);
  let s = normalize(U.soleil.xyz - i.m);
  // La neige : un bleu de nuit dans l'ombre, le ciel au-dessus, le soleil qui traverse le bord.
  var c = vec3f(.11, .17, .36) + vec3f(.55, .68, .95) * saturate(n.y * .7 + n.z * .35 + .05) + vec3f(.9, .5, .55) * pow(saturate(1. - dot(n, v)), 2.) * .5 * saturate(U.soleil.w);
  c += vec3f(1., .75, .55) * saturate(dot(n, s)) * .5 + lumieres(i.m, reflect(-v, n), n) * .3;
  // Des cristaux qui s'allument un par un quand le regard tourne.
  let h = hasard(u32(dot(floor(i.m * 90.) + 900., vec3f(1., 1811., 3271.))));
  c += vec3f(3.) * step(.965, h.x) * pow(saturate(sin(h.y * TAU + dot(v, h.zwx - .5) * 60.)), 12.);
  return vec4f(c, 1.);
}

//[lisse
struct E { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f }
fn ruban(a: vec4f, b: vec4f, large: f32, coin: vec2f) -> vec4f {
  // Un trait lumineux de a vers b, large d'un nombre de pixels, toujours face à nous.
  let pa = a.xy / a.w;
  let pb = b.xy / b.w;
  var d = (pa - pb) * U.taille.xy;
  let l = length(d);
  d = select(vec2f(1., 0.), d / max(l, 1e-6), l > 1e-3);
  let o = d * coin.x * large + vec2f(-d.y, d.x) * coin.y * large;
  let q = select(b, a, coin.x > 0.);
  return vec4f(q.xy + o * 2. * U.taille.zw * q.w, q.zw);
}
fn coinDe(v: u32) -> vec2f { return vec2f(f32(v & 1u), f32(v >> 1u)) * 2. - 1.; }
const RIEN = vec4f(0., 0., 2., 1.);
@vertex fn vsEtoile(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let h = hasard(i + 11u);
  let coin = coinDe(v);
  var teinte = mix(vec3f(1., .62, .38), vec3f(.55, .72, 1.), smoothstep(.15, .6, fract(h.w * 7.))) * (.25 + 1.6 * pow(fract(h.w * 13.), 6.));
  let u = U.divers.w;
  if (i >= 2600u) {
    // Les lointaines, fixes : elles scintillent à peine.
    let z = h.x * 2. - 1.;
    let q = projeter(U.cam.xyz + vec3f(sqrt(1. - z * z) * cos(h.y * TAU), sqrt(1. - z * z) * sin(h.y * TAU), z) * 900.);
    if (q.w < 1.) { return E(RIEN, coin, vec4f(0.)); }
    teinte *= .5 * (1. - U.vol.z) * (.75 + .25 * sin(U.cam.w * (1. + h.z * 3.) + h.z * 40.));
    return E(ruban(q, q, u * (.9 + h.z), coin), coin, vec4f(teinte, 1.));
  }
  let a = h.x * TAU;
  let r = 2.2 + 44. * h.y;
  let profond = fract(h.z + (U.vol.x - U.cam.z) / 160.);
  let p = vec3f(cos(a) * r, sin(a) * r, U.cam.z - 160. + profond * 160.);
  var tete = projeter(p);
  let queue = projeter(p - vec3f(0., 0., .02 + U.vol.y * .022));
  if (tete.w < .4) { return E(RIEN, coin, vec4f(0.)); }
  let large = max(u, U.taille.y * .0011 * 60. / tete.w * .35);
  let long = length((tete.xy / tete.w - queue.xy / queue.w) * U.taille.xy) * .5;
  teinte = mix(teinte, teinte * vec3f(.6, 1., 2.) + vec3f(.05, .1, .25), U.vol.z);
  let force = smoothstep(0., .25, profond) * (1. + 7. * U.vol.z) / (1. + long / large * .10) * min(1., 9. / large);
  return E(ruban(tete, queue, large, coin), coin, vec4f(teinte * force, long / (long + large * 2.)));
}
fn trainee(i: E) -> vec4f {
  let x = saturate(1. - abs(i.uv.y));
  let y = saturate((1. - abs(i.uv.x)) / (1. - i.c.w * .85));
  return vec4f(i.c.rgb * x * x * y * y * 2.2, 0.);
}

@fragment fn fsEtoile(i: E) -> @location(0) vec4f { return trainee(i); }

struct Grain { p: vec3f, vie: f32, v: vec3f, genre: f32 }
@group(0) @binding(8) var<storage, read> grains: array<Grain>;
@vertex fn vsGrain(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let g = grains[i];
  let coin = coinDe(v);
  let a = projeter(g.p);
  if (g.vie <= 0. || a.w < .3) { return E(RIEN, coin, vec4f(0.)); }
  let h = hasard(i + 5u);
  let u = U.divers.w;
  if (g.genre > 1.5) {
    // Un flocon : net près du logo, large et flou près de nous.
    let flou = abs(a.w - U.cam.z) * .0022;
    let t = max(u * .8, (.012 + .012 * h.x + flou * .5) / a.w / U.haut.w * U.taille.y);
    let f = min(1., pow(.02 / (.02 + flou), 1.4)) * smoothstep(0., 1.2, min(g.vie, 3.)) * smoothstep(.6, 2.2, a.w);
    return E(ruban(a, a, t, coin), coin, vec4f(vec3f(.75, .86, 1.1) * f * (.45 + .6 * h.y), -1.));
  }
  let b = projeter(g.p - g.v * .022);
  if (b.w < .3) { return E(RIEN, coin, vec4f(0.)); }
  let x = saturate(g.vie * 1.1);
  var c = mix(vec3f(1., .16, .03), mix(vec3f(1., .55, .16), vec3f(1., .93, .8), x * x), saturate(x * 2.2)) * (.5 + 5. * x * x);
  if (g.genre > .5) { c = mix(vec3f(.2, .35, 1.), vec3f(.7, .95, 1.), x) * 2.4 * x; }
  c *= .4 + 1.4 * h.y * h.y + 2. * step(.93, h.z) * (.5 + .5 * sin(U.cam.w * 60. * h.x));
  let large = max(u * .8, (.004 + .008 * h.w) / a.w / U.haut.w * U.taille.y);
  return E(ruban(a, b, large, coin), coin, vec4f(c * smoothstep(.3, 1.5, a.w), .35));
}
@fragment fn fsGrain(i: E) -> @location(0) vec4f {
  if (i.c.w < 0.) {
    let d = saturate(1. - dot(i.uv, i.uv));
    return vec4f(i.c.rgb * d * d, 0.);
  }
  return trainee(i);
}
//]
//[pixel
// En gros pixels : des points carrés posés juste sur la grille de l'écran, et des traits d'un pixel.
struct Grain { p: vec3f, vie: f32, v: vec3f, genre: f32 }
@group(0) @binding(8) var<storage, read> grains: array<Grain>;
const RIEN = vec4f(0., 0., 2., 1.);
fn grille(a: vec4f) -> vec2f { return (a.xy / a.w * .5 + .5) * U.taille.xy; }
fn coinDe(v: u32) -> vec2f { return vec2f(f32(v & 1u), f32(v >> 1u)) * 2. - 1.; }
struct E { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f }
// Un lutin de n pixels de côté. forme : 0, un carré de lumière ; moins de 0, une croix ; plus de 0, un rond plein.
fn lutin(a: vec4f, n: f32, v: u32, c: vec3f, forme: f32) -> E {
  let p = grille(a);
  let o = coinDe(v) * n * .5;
  let s = select(round(p), floor(p) + .5, fract(n * .5) > .1) + o;
  return E(vec4f((s * U.taille.zw * 2. - 1.) * a.w, a.zw), o, vec4f(c, forme * n * n * .22));
}
@fragment fn fsLutin(i: E) -> @location(0) vec4f {
  let d = abs(i.uv);
  var c = i.c.rgb;
  if (i.c.w < 0.) {
    if (min(d.x, d.y) > .4) { discard; }
    c /= 1. + .8 * (d.x + d.y);
  }
  if (i.c.w > 0. && dot(d, d) > i.c.w) { discard; }
  return vec4f(c, step(.001, i.c.w));
}
struct Q { @builtin(position) pos: vec4f, @location(0) c: vec3f }
// Un trait de a, plein de lumière, à b, éteint.
fn filer(a: vec4f, b: vec4f, v: u32, c: vec3f) -> Q {
  let pa = floor(grille(a)) + .5;
  let pb = floor(grille(b)) + .5;
  if (a.w < .3 || b.w < .3 || all(pa == pb)) { return Q(RIEN, c); }
  let w = select(a.w, b.w, v == 1u);
  return Q(vec4f((select(pa, pb, v == 1u) * U.taille.zw * 2. - 1.) * w, a.z, w), c * f32(1u - v));
}
@fragment fn fsTrait(i: Q) -> @location(0) vec4f { return vec4f(i.c, 0.); }

const FILANTES = 900u;
struct Astre { a: vec4f, b: vec4f, c: vec3f, h: vec4f }
fn etoile(i: u32) -> Astre {
  let h = hasard(i + 11u);
  let teinte = mix(vec3f(1., .72, .32), vec3f(.42, .68, 1.), smoothstep(.2, .5, fract(h.w * 7.)));
  if (i >= FILANTES) {
    let z = h.x * 2. - 1.;
    let q = projeter(U.cam.xyz + vec3f(sqrt(1. - z * z) * cos(h.y * TAU), sqrt(1. - z * z) * sin(h.y * TAU), z) * 900.);
    return Astre(q, q, teinte * (1. - U.vol.z), h);
  }
  let a = h.x * TAU;
  let r = 2.2 + 44. * h.y;
  let profond = fract(h.z + (U.vol.x - U.cam.z) / 160.);
  let p = vec3f(cos(a) * r, sin(a) * r, U.cam.z - 160. + profond * 160.);
  let c = mix(teinte, vec3f(.45, .72, 1.5), U.vol.z) * smoothstep(0., .3, profond) * (.35 + .9 * profond * profond + 2. * U.vol.z);
  return Astre(projeter(p), projeter(p - vec3f(0., 0., U.vol.y * .024)), c, h);
}
@vertex fn vsEtoile(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let e = etoile(i);
  if (e.a.w < .4) { return lutin(RIEN, 0., v, e.c, 0.); }
  if (i < FILANTES) { return lutin(e.a, select(1., 2., e.a.w < 22.), v, e.c, 0.); }
  // Quelques grandes, en croix, qui scintillent.
  let grande = e.h.z > .93;
  let vif = .5 + .5 * sin(U.cam.w * (1. + e.h.w * 3.) + e.h.w * 40.);
  return lutin(e.a, select(1., 3. + 2. * step(.6, vif), grande), v, e.c * select(.12 + .5 * e.h.z * e.h.z, .9, grande), select(0., -1., grande));
}
@vertex fn vsFilante(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Q {
  let e = etoile(i);
  return filer(e.a, e.b, v, e.c * .8);
}

fn feu(g: Grain, h: vec4f) -> vec3f {
  let x = saturate(g.vie * 1.1);
  if (g.genre > .5) { return mix(vec3f(.12, .25, 1.), vec3f(.6, .95, 1.), x) * 1.6 * x; }
  let c = mix(vec3f(.5, .02, .12), mix(vec3f(1., .20, .02), mix(vec3f(1., .60, .10), vec3f(1., .95, .75), saturate(x * 3. - 2.)), saturate(x * 3. - 1.)), saturate(x * 3.));
  return c * (.6 + 2.4 * x * x) * (.6 + .8 * h.y);
}
@vertex fn vsGrain(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let g = grains[i];
  let a = projeter(g.p);
  let h = hasard(i + 5u);
  if (g.vie <= 0. || a.w < .3) { return lutin(RIEN, 0., v, vec3f(0.), 0.); }
  let gros = U.taille.y * .5 / a.w / U.haut.w;
  if (g.genre > 1.5) {
    // Un flocon : plein, plus gros et plus clair quand il est proche.
    let n = clamp(round((.022 + .03 * h.x) * gros), 1., 5.);
    return lutin(a, n, v, mix(vec3f(.13, .20, .46), vec3f(.80, .84, 1.), saturate(gros * .016 + h.y * .5 - .5)), 1.);
  }
  return lutin(a, clamp(round((.012 + .03 * h.w * h.w) * gros), 1., 3.), v, feu(g, h), 0.);
}
@vertex fn vsQueue(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Q {
  let g = grains[i];
  if (g.vie <= 0. || g.genre > 1.5) { return Q(RIEN, vec3f(0.)); }
  return filer(projeter(g.p), projeter(g.p - g.v * .045), v, feu(g, hasard(i + 5u)) * .7);
}

// Le contour : la lettre redessinée à l'envers, d'un pixel plus large (bleu nuit), puis de deux (violet).
// Un peu en retrait : il ne perce pas la neige posée dessus.
@vertex fn vsContour(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: f32, @builtin(instance_index) j: u32) -> Q {
  let i = u32(k + .5);
  var q = projeter(poser(i, p));
  let m = tourner(i, n);
  let d = vec2f(dot(m, U.droite.xyz), dot(m, U.haut.xyz));
  let l = length(d);
  q = vec4f(q.xy + d / max(l, .001) * smoothstep(.1, .4, l) * (1. + f32(j)) * 2. * U.taille.zw * q.w, q.z * (.97 - .02 * f32(j)), q.w);
  return Q(q, mix(vec3f(.001, .001, .014), vec3f(.05, .008, .30), f32(j)));
}
@fragment fn fsContour(i: Q) -> @location(0) vec4f { return vec4f(i.c, 1.); }

// L'éclat au coin d'une lettre : une croix qui grandit, puis s'éteint.
@vertex fn vsBrillant(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let u = U.cam.w * .37 + hasard(i).x * 9.;
  let h = hasard(i + u32(u) * 31u);
  let s = saturate(1. - abs(fract(u) * 9. - 1.));
  let k = i * 3u + u32(h.x * 3.);
  let l = lettres[min(k, 16u)];
  let a = projeter(poser(min(k, 16u), vec3f(l.d.z * select(-1., 1., h.y > .5), .45, EPAIS)));
  if (s <= 0. || U.eclat.x < 1.) { return lutin(RIEN, 0., v, vec3f(0.), 0.); }
  return lutin(a, 1. + 2. * round(s * (3. + 3. * h.z)), v, vec3f(2.2, 2.6, 3.4), -1.);
}
//]

// La barrière éclate : chaque triangle de sa maille s'envole en tournant, puis devient flocon.
struct T { @builtin(position) pos: vec4f, @location(0) b: vec3f, @location(1) m: vec3f, @location(2) n: vec3f, @location(3) @interpolate(flat) f: vec2f }
@vertex fn vsEclat(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> T {
  let cote = .30;
  let ligne = f32(i / 104u) - 34.;
  let col = f32(i % 104u) - 52.;
  let envers = (i32(col) + i32(ligne)) & 1;
  let c = vec2f(col * cote * .5, (ligne + .5) * cote * .8660254);
  let h = hasard(i + 3u);
  let r = length(c);
  let t = U.eclat.x - r / 15.;
  var b = vec3f(0.);
  b[v] = 1.;
  if (t < 0. || t > 5.5 || U.eclat.x < 0.) { return T(RIEN, b, b, b, vec2f(0.)); }
  let a = (f32(v) / 3. + .25) * TAU + select(0., TAU * .5, envers == 1);
  let grand = cote * .57735 * mix(1., .10 + .1 * h.w, smoothstep(.15, 2.6, t));
  var q = vec3f(cos(a), sin(a), 0.) * grand;
  // La rotation, autour d'un axe tiré au sort, qui ralentit.
  let axe = normalize(h.xyz - .5 + 1e-3);
  let w = (1. - exp(-t * .9)) * (4. + 13. * h.w);
  let k = cos(w);
  q = q * k + cross(axe, q) * sin(w) + axe * dot(axe, q) * (1. - k);
  let n = vec3f(0., 0., 1.) * k + cross(axe, vec3f(0., 0., 1.)) * sin(w) + axe * axe.z * (1. - k);
  let vite = (2.4 + 9. * h.y * h.y) * (.35 + .9 * exp(-r * .28));
  let d = normalize(vec3f(c * (.5 + .5 * h.z) + (h.xz - .5) * .8, 1.5 + 2.4 * h.x));
  let m = vec3f(c, .22) + d * vite * (1. - exp(-t * 1.15)) / 1.15 + vec3f(.12 * sin(t + h.x * 9.), -.09 * t * t, 0.) + q;
  return T(projeter(m), b, m, n, vec2f(t, h.w));
}
@fragment fn fsEclat(i: T, @builtin(front_facing) devant: bool) -> @location(0) vec4f {
  let n = normalize(i.n) * select(-1., 1., devant);
  let v = normalize(U.cam.xyz - i.m);
  let r = reflect(-v, n);
  let f = .06 + .94 * pow(saturate(1. - abs(dot(n, v))), 4.);
//[lisse
  let bord = smoothstep(.10, .0, min(i.b.x, min(i.b.y, i.b.z)));
//]
//[pixel
  let fin = i.b / fwidth(i.b);
  let bord = step(min(fin.x, min(fin.y, fin.z)), 1.);
//]
  let vieux = smoothstep(5.5, 3.6, i.f.x);
  let vif = exp(-i.f.x * 1.6);
  var c = (textureSampleLevel(env, lin, r, 0.).rgb * 1.6 + chrome(r) * .8) * (f + .14) + vec3f(.16, .62, 1.) * bord * (.16 + 1.7 * vif);
  c += vec3f(.12, .30, .8) * vif * vif * .35;
  c += vec3f(4.) * pow(saturate(dot(r, normalize(vec3f(.3, .6, .7)))), 60.);
  let loin = smoothstep(.5, 2.5, dot(i.m - U.cam.xyz, U.avant.xyz));
  return vec4f(c, .16 + .3 * f) * vieux * loin;
}
