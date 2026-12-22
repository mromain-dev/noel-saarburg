// Ce que les effets du jeu partagent. À mettre en tête de chaque shader (src/gpu/socle.ts, `avecLeSocle`).
struct Plein { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn plein(@builtin(vertex_index) i: u32) -> Plein {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Plein(vec4f(p.x * 2. - 1., 1. - p.y * 2., 0., 1.), p);
}
const TAU = 6.2831853;
fn melange(x: u32) -> u32 {
  var s = x * 747796405u + 2891336453u;
  s = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (s >> 22u) ^ s;
}
// Quatre nombres au hasard, de 0 à 1, toujours les mêmes pour le même rang.
fn hasard(i: u32) -> vec4f {
  let a = melange(i);
  let b = melange(a);
  let c = melange(b);
  return vec4f(vec4u(a, b, c, melange(c)) >> vec4u(8u)) / 16777216.;
}
// Un bruit doux, en trois dimensions, de 0 à 1.
fn bruit(p: vec3f) -> f32 {
  let i = vec3i(floor(p));
  let f = fract(p);
  let u = f * f * (3. - 2. * f);
  var r = 0.;
  for (var k = 0; k < 8; k++) {
    let c = vec3i(k & 1, (k >> 1) & 1, k >> 2);
    let q = vec3u(i + c + 4096);
    let w = mix(1. - u, u, vec3f(c));
    r += w.x * w.y * w.z * f32(melange(q.x + melange(q.y + melange(q.z))) >> 8u) / 16777216.;
  }
  return r;
}
// La lumière qui dépasse le blanc se plie dessous, sans changer ce qui est sombre.
fn plier(x: vec3f) -> vec3f {
  let y = max(x.r, max(x.g, x.b));
  if (y < .8) { return x; }
  let z = 1. - .04 / (y - .6);
  return mix(x * z / y, vec3f(z), 1. - 1. / (.12 * (y - z) + 1.));
}
