// Le fond : la nébuleuse en volume, traversée rayon par rayon, son reflet pour le chrome, et le ciel de l'image.
@group(0) @binding(8) var t0: texture_2d<f32>;
struct Plein { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn plein(@builtin(vertex_index) i: u32) -> Plein {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Plein(vec4f(p.x * 2. - 1., 1. - p.y * 2., 0., 1.), p);
}
fn gaz(p: vec3f) -> vec4f {
  let q = p * vec3f(.0125, .0125, .0095) + vec3f(0., 0., -U.vol.w);
  let n = textureSampleLevel(bruit, rep, q, 0.);
  let m = textureSampleLevel(bruit, rep, q * 3.7 + n.xyz * .22, 0.);
  // Un couloir plus clair au milieu, pour que le logo se lise.
  let r = length(p.xy * vec2f(1., .8));
  let creux = .27 * exp(-r * r * .0035);
  let d = n.x * .62 + n.y * .28 + (m.w - .5) * .22 + (m.x - .5) * .2 - .53 - creux;
  return vec4f(max(d, 0.) * 4.2, n.z, m.w, pow(saturate((n.w * .6 + m.w * .4 - .52) * 3.6), 3.));
}
fn marche(ro: vec3f, rd: vec3f, g: f32, pas: i32) -> vec4f {
  var c = vec3f(0.);
  var clair = 1.;
  let s = U.soleil.xyz;
  let feu = step(0., U.eclat.x);
  for (var k = 0; k < pas; k++) {
    let u = (f32(k) + g) / f32(pas);
    let t = 5. + 150. * u * u;
    let dt = 300. * u / f32(pas);
    let p = ro + rd * t;
    let x = gaz(p);
    let vers = s - p;
    let l2 = dot(vers, vers);
    // L'onde de l'éclat : une coquille de lumière qui traverse le gaz.
    let coque = (length(p) - U.eclat.y) / (3. + U.eclat.y * .12);
    let o = feu * exp(-coque * coque) * 8. / (6. + U.eclat.y);
    if (x.x > .002) {
      let ombre = exp(-gaz(p + normalize(vers) * 7.).x * 5.5);
      let teinte = mix(mix(vec3f(.012, .10, .55), vec3f(.20, .025, .62), smoothstep(.42, .56, x.y)), vec3f(.66, .025, .42), smoothstep(.56, .72, x.y));
      // Des filaments électriques, cyan et magenta, comme sur la nébuleuse peinte du studio.
      let eclair = mix(vec3f(.06, .62, 1.), vec3f(1., .07, .62), smoothstep(.46, .56, x.y)) * x.w;
      let filet = smoothstep(.45, .85, x.z);
      let e = teinte * (.02 + .30 * filet) + eclair * .5 + (teinte * 1.5 + eclair * 4.) * ombre * U.soleil.w * 1.9 / (1. + l2 * .0022) + mix(vec3f(.3, .7, 1.), vec3f(1., .5, .8), x.y) * o * 2.;
      let a = 1. - exp(-x.x * dt * .16);
      c += clair * e * a;
      clair *= 1. - a;
      if (clair < .02) { break; }
    }
    c += clair * vec3f(.25, .5, 1.) * o * .012 * dt;
  }
  return vec4f(c, clair);
}
@fragment fn nebuleuse(i: Plein) -> @location(0) vec4f {
  let d = rayon(i.uv);
  let grain = fract(52.9829189 * fract(dot(i.pos.xy, vec2f(.06711056, .00583715))) + U.reglage.x * .61803399);
//[lisse
  let neuf = marche(U.cam.xyz, d, grain, 34);
  let garde = .9;
//]
//[pixel
  let neuf = marche(U.cam.xyz, d, grain, 52);
  let garde = .94;
//]
  // L'image d'avant, remise à sa place : le bruit se fond d'une image à l'autre.
  let z = dot(d, U.pavant.xyz);
  let v = vec2f(dot(d, U.pdroite.xyz) / U.pdroite.w, -dot(d, U.phaut.xyz) / U.phaut.w) / z * .5 + .5;
  let dans = z > 0. && all(v > vec2f(0.)) && all(v < vec2f(1.)) && U.reglage.x > 1.;
  return mix(neuf, textureSampleLevel(t0, lin, v, 0.), select(0., mix(garde, .55, max(U.vol.z, U.eclat.z)), dans));
}
struct Face { x: vec4f, y: vec4f, z: vec4f }
@group(0) @binding(9) var<uniform> face: Face;
@fragment fn reflet(i: Plein) -> @location(0) vec4f {
  let n = i.uv * 2. - 1.;
  let d = normalize(face.z.xyz + face.x.xyz * n.x + face.y.xyz * n.y);
  let c = marche(vec3f(0., 0., 1.), d, .5, 20);
  let s = dot(d, normalize(U.soleil.xyz));
  return vec4f(c.rgb + vec3f(1., .8, .6) * U.soleil.w * exp((s - 1.) * 60.) * 5. * c.a, 1.);
}
@group(0) @binding(10) var ciel0: texture_2d<f32>;
@fragment fn ciel(i: Plein) -> @location(0) vec4f {
  let d = rayon(i.uv);
//[pixel
  let b = textureLoad(ciel0, vec2i(i.pos.xy), 0);
//]
//[lisse
  // Quatre lectures décalées effacent la trame de la petite image.
  let o = .75 / vec2f(textureDimensions(ciel0));
  let b = (textureSampleLevel(ciel0, lin, i.uv + o, 0.) + textureSampleLevel(ciel0, lin, i.uv - o, 0.) + textureSampleLevel(ciel0, lin, i.uv + vec2f(o.x, -o.y), 0.) + textureSampleLevel(ciel0, lin, i.uv + vec2f(-o.x, o.y), 0.)) * .25;
//]
  // Un peu de grain fin, à pleine définition, que la nébuleuse calculée en petit n'a pas.
  let f = textureSampleLevel(bruit, rep, d * vec3f(1.9, 1.9, 1.) + vec3f(0., 0., -U.vol.w * .4), 0.);
  let s = normalize(U.soleil.xyz - U.cam.xyz);
  let a = acos(clamp(dot(d, s), -1., 1.));
  let feu = U.soleil.w * (vec3f(1., .86, .7) * 14. * exp(-a * a * 9000.) + vec3f(.75, .45, .55) * .34 * exp(-a * 17.) + vec3f(.16, .22, .8) * .06 * exp(-a * 4.5));
  return vec4f(b.rgb * (.55 + .9 * f.w * f.w) + feu * (.15 + .85 * b.a) + vec3f(.0015, .002, .006), 1.);
}
