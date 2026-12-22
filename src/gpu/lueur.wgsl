// La lueur : une pyramide d'images de plus en plus petites, floutées en remontant.
@group(0) @binding(0) var lin: sampler;
@group(0) @binding(1) var t0: texture_2d<f32>;
@group(0) @binding(2) var t1: texture_2d<f32>;
fn vue(uv: vec2f) -> vec3f { return textureSampleLevel(t0, lin, uv, 0.).rgb; }
@fragment fn reduire(i: Plein) -> @location(0) vec4f {
  let o = .5 / vec2f(textureDimensions(t0));
  return vec4f((vue(i.uv) * 4. + vue(i.uv + o * 2.) + vue(i.uv - o * 2.) + vue(i.uv + o * vec2f(2., -2.)) + vue(i.uv + o * vec2f(-2., 2.))) / 8., 1.);
}
@fragment fn agrandir(i: Plein) -> @location(0) vec4f {
  let o = .5 / vec2f(textureDimensions(t0));
  var c = vue(i.uv + vec2f(-o.x * 2., 0.)) + vue(i.uv + vec2f(o.x * 2., 0.)) + vue(i.uv + vec2f(0., o.y * 2.)) + vue(i.uv - vec2f(0., o.y * 2.));
  c += 2. * (vue(i.uv + o) + vue(i.uv - o) + vue(i.uv + o * vec2f(1., -1.)) + vue(i.uv + o * vec2f(-1., 1.)));
  return vec4f(c / 12. + textureSampleLevel(t1, lin, i.uv, 0.).rgb, 1.);
}
