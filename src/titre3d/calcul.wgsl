// Les calculs de la puce graphique : le bruit de la nébuleuse, les vagues de la barrière, les grains.
@group(0) @binding(8) var t0: texture_2d<f32>;
@group(0) @binding(9) var volume: texture_storage_3d<rgba8unorm, write>;
@group(0) @binding(10) var sortie: texture_storage_2d<rgba16float, write>;
struct Grain { p: vec3f, vie: f32, v: vec3f, genre: f32 }
@group(0) @binding(11) var<storage, read_write> grains: array<Grain>;

fn h3(c: vec3i, n: i32) -> vec3f {
  let q = vec3u((c % n + n) % n);
  return hasard(q.x + q.y * 97u + q.z * 9973u + u32(n) * 65537u).xyz;
}
fn perlin(p: vec3f, n: i32) -> f32 {
  let c = vec3i(floor(p));
  let f = fract(p);
  let u = f * f * f * (f * (f * 6. - 15.) + 10.);
  var s = 0.;
  for (var i = 0; i < 8; i++) {
    let o = vec3i(i & 1, (i >> 1) & 1, i >> 2);
    let g = normalize(h3(c + o, n) * 2. - 1. + 1e-4);
    let w = mix(1. - u, u, vec3f(o));
    s += dot(g, f - vec3f(o)) * w.x * w.y * w.z;
  }
  return s;
}
fn cellules(p: vec3f, n: i32) -> f32 {
  let c = vec3i(floor(p));
  let f = fract(p);
  var m = 1.;
  for (var i = 0; i < 27; i++) {
    let o = vec3i(i % 3, (i / 3) % 3, i / 9) - 1;
    let d = vec3f(o) + h3(c + o, n) - f;
    m = min(m, dot(d, d));
  }
  return 1. - sqrt(m);
}
// Quatre bruits qui se répètent sans couture : les nuages, les grumeaux, la couleur, les filaments.
@compute @workgroup_size(4, 4, 4) fn bruiter(@builtin(global_invocation_id) g: vec3u) {
  let p = (vec3f(g) + .5) / 64.;
  var a = 0.;
  var fil = 0.;
  var k = 1.;
  for (var o = 0; o < 4; o++) {
    let n = 4 << u32(o);
    let v = perlin(p * f32(n), n);
    a += v * k;
    fil += (1. - abs(v) * 2.4) * k;
    k *= .52;
  }
  let w = cellules(p * 4., 4) * .6 + cellules(p * 9., 9) * .28 + cellules(p * 18., 18) * .12;
  textureStore(volume, g, saturate(vec4f(a * .62 + .5, w, perlin(p * 3. + 9., 3) * .8 + .5, fil * .53)));
}

// L'équation des ondes sur la barrière : 16 unités de côté, 256 cases. Chaque lettre y imprime sa forme.
@compute @workgroup_size(8, 8) fn onduler(@builtin(global_invocation_id) g: vec3u) {
  let c = vec2i(g.xy);
  let o = textureLoad(t0, c, 0);
  var s = 0.;
  for (var i = 0; i < 9; i++) {
    let d = vec2i(i % 3, i / 3) - 1;
    let q = clamp(c + d, vec2i(0), vec2i(255));
    s += textureLoad(t0, q, 0).r * select(select(.05, .2, d.x * d.y == 0), -1., d.x == 0 && d.y == 0);
  }
  let p = (vec2f(c) + .5) / 16. - 8.;
  var v = (o.g + s * .32) * .988;
  for (var i = 0; i < 4; i++) {
    let j = U.jets[i];
    if (j.w <= 0. || j.y <= 0.) { continue; }
    let uv = p / DEMI * .5 + .5;
    if (any(abs(p) > DEMI)) { continue; }
    let f = textureLoad(champ, vec2i(uv * vec2f(384., 272.)), 0);
    if (u32(f.g + .5) == u32(j.z)) { v += j.w * .11 * smoothstep(.06, -.03, f.r); }
  }
  let bord = smoothstep(8., 6.6, max(abs(p.x), abs(p.y)));
  let h = (o.r + v) * .999 * bord;
  textureStore(sortie, c, vec4f(h, v * bord, max(o.b * .975, abs(v) * 4.) * bord, 1.));
}

fn remous(p: vec3f) -> vec3f {
  let q = p * .11 + vec3f(0., U.cam.w * .013, 0.);
  return textureSampleLevel(bruit, rep, q, 0.).xyz * 2. - vec3f(1., .9, 1.);
}
// Les grains : d'abord les étincelles, puis (les derniers) les flocons. Ils rebondissent et se posent sur les lettres.
@compute @workgroup_size(64) fn animer(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  let n = arrayLength(&grains);
  let flocons = n / 3u;
  var a = grains[i];
  let dt = U.avant.w;
  let h = hasard(i * 7u + u32(U.reglage.x) * 7919u);
  if (i >= n - flocons) {
    a.genre = 2.;
    a.vie -= dt;
    if (U.divers.z < .5) { a.vie = 0.; }
    else if (a.vie <= 0. || a.p.y < -9.) {
      let debut = U.eclat.x < 1.6;
      let large = vec3f(5. + U.cam.z * .32, 9., 7.);
      a.p = vec3f(h.x * 2. - 1., select(1., h.y * 2. - .3, debut), h.z * 2. - 1.) * large + vec3f(0., 0., 3.);
      a.v = vec3f(0., -.6, 0.);
      a.vie = 12. + h.w * 16.;
    } else if (a.vie < 90.) {
      let vent = remous(a.p) * vec3f(1.3, .5, 1.) + vec3f(.16, -.62 - .3 * hasard(i).x, 0.);
      a.v += (vent - a.v) * min(1., dt * 2.);
      a.p += a.v * dt;
      if (abs(a.p.z) < .3 && logo(a.p) < .012) {
        // Posé : il reste là un moment, puis il fond dans la couche.
        a.vie = 100.;
      }
    } else if (a.vie < 98.) { a.vie = 0.; }
    grains[i] = a;
    return;
  }
  for (var k = 0; k < 4; k++) {
    let j = U.jets[k];
    let rang = (i + (n - flocons) - u32(j.x)) % (n - flocons);
    if (rang >= u32(j.y)) { continue; }
    let l = lettres[u32(j.z)];
    let fort = abs(j.w);
    // Un point au hasard dans la lettre, ramené sur son bord par le champ de distance.
    let vol = l.d.y < .5;
    let q = vec2f(cos(h.x * TAU), sin(h.x * TAU)) * h.y * select(.75, .5, vol);
    var p = vec3f(l.a.w, l.b.w, l.c.w) + vec3f(q, 0.);
    var dehors = normalize(vec3f(q, 0.) + 1e-3);
    if (!vol) {
      p.z = 0.;
      dehors = pente(p);
      p -= dehors * logo(p) * .98;
      p.z = .2;
      dehors.z = 0.;
    }
    a.p = p;
    a.genre = select(0., 1., vol);
    let feu = pow(h.z, 3.);
    a.v = dehors * (1. + 7. * feu) * min(fort, 2.) + (hasard(i + 77u).xyz - .5) * vec3f(1.6, 1.6, 2.4) * fort;
    a.v.z += select(.2, 1.8, U.eclat.x > 0.) * fort * h.w;
    if (vol) { a.v = vec3f(q * 3., 12. * h.w); }
    a.vie = select(.5 + 1.5 * h.w * h.w, .25 + .5 * h.w, vol) * (1. + step(0., U.eclat.x) * 1.2);
  }
  if (a.vie > 0.) {
    a.vie -= dt;
    a.v = a.v * exp(-dt * 2.1) + (remous(a.p * 3.) * 3.4 + vec3f(0., -.9, 0.)) * dt;
    a.p += a.v * dt;
    if (abs(a.p.z) < .35 && a.genre < .5) {
      let d = logo(a.p);
      if (d < 0.) {
        let m = pente(a.p);
        a.p -= m * d;
        a.v = reflect(a.v, m) * .55;
      }
    }
  }
  grains[i] = a;
}
