// Après la scène : la lueur, les rayons du soleil entre les lettres, la barrière qui déforme tout, et la pellicule.
@group(0) @binding(8) var t0: texture_2d<f32>;
@group(0) @binding(9) var t1: texture_2d<f32>;
@group(0) @binding(10) var t2: texture_2d<f32>;
struct Plein { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn plein(@builtin(vertex_index) i: u32) -> Plein {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Plein(vec4f(p.x * 2. - 1., 1. - p.y * 2., 0., 1.), p);
}
// Où le rayon de ce pixel traverse la barrière.
fn surLaBarriere(uv: vec2f) -> vec2f {
  let d = rayon(uv);
  return (U.cam.xyz + d * (.22 - U.cam.z) / d.z).xy;
}
fn barriere(p: vec2f) -> vec3f {
  let force = U.reglage.z;
  if (force <= 0. || max(abs(p.x), abs(p.y)) > 7.9) { return vec3f(0.); }
  let e = min(max(textureSampleLevel(onde, lin, p / 16. + .5, 0.).b - .05, 0.), 1.1) * force;
  // Trois familles de lignes : la maille de triangles.
  let u = vec3f(p.y, dot(p, vec2f(.8660254, .5)), dot(p, vec2f(.8660254, -.5))) / .2598076;
  let d = abs(fract(u + .5) - .5) * .2598076;
  let m = min(d.x, min(d.y, d.z));
  let h = hasard(u32(dot(floor(u) + 64., vec3f(1., 157., 24571.))));
  let fil = smoothstep(.011, .002, m) * 2.4 + exp(-m * 42.) * .5;
  let vif = saturate(e);
  let passe = step(U.eclat.x * 15., length(p)) ;
  let teinte = mix(vec3f(.45, .10, 1.), mix(vec3f(.10, .65, 1.), vec3f(.8, .97, 1.), vif * vif), saturate(e * 1.9));
  return teinte * (fil * e * 1.5 + (h.x * h.x) * e * e * 1.1) * passe;
}
fn vue(uv: vec2f) -> vec3f { return textureSampleLevel(t0, lin, uv, 0.).rgb; }

// La réduction : la première prend aussi la barrière, pour qu'elle rayonne.
@fragment fn premiere(i: Plein) -> @location(0) vec4f {
  let o = U.taille.zw;
  var c = vec3f(0.);
  for (var k = 0; k < 4; k++) {
    let s = min(vue(i.uv + (vec2f(f32(k & 1), f32(k >> 1)) * 2. - 1.) * o), vec3f(60.));
    c += s / (1. + max(s.r, max(s.g, s.b)) * .25);
  }
  c *= .25;
  c = c / max(1. - max(c.r, max(c.g, c.b)) * .25, .05);
  return vec4f(c + barriere(surLaBarriere(i.uv)), 1.);
}
@fragment fn reduire(i: Plein) -> @location(0) vec4f {
  let o = .5 / vec2f(textureDimensions(t0));
  return vec4f((vue(i.uv) * 4. + vue(i.uv + o * 2.) + vue(i.uv - o * 2.) + vue(i.uv + o * vec2f(2., -2.)) + vue(i.uv + o * vec2f(-2., 2.))) / 8., 1.);
}
@fragment fn agrandir(i: Plein) -> @location(0) vec4f {
  let o = .5 / vec2f(textureDimensions(t0));
  var c = vue(i.uv + vec2f(-o.x * 2., 0.)) + vue(i.uv + vec2f(o.x * 2., 0.)) + vue(i.uv + vec2f(0., o.y * 2.)) + vue(i.uv - vec2f(0., o.y * 2.));
  c += 2. * (vue(i.uv + o) + vue(i.uv - o) + vue(i.uv + o * vec2f(1., -1.)) + vue(i.uv + o * vec2f(-1., 1.)));
  // L'étage de même taille s'ajoute : une lueur fine et une lueur large à la fois.
  return vec4f(c / 12. * .95 + textureSampleLevel(t1, lin, i.uv, 0.).rgb, 1.);
}
fn astre() -> vec3f {
  let s = projeter(U.soleil.xyz);
  return vec3f(vec2f(s.x, -s.y) / s.w * .5 + .5, step(0., s.w));
}
// Les rayons : on remonte vers le soleil, et ce qu'une lettre cache manque à la lumière.
@fragment fn rayons(i: Plein) -> @location(0) vec4f {
  let a = astre();
  let pas = (a.xy - i.uv) / 26.;
  let g = fract(52.9829189 * fract(dot(i.pos.xy, vec2f(.06711056, .00583715))) + U.reglage.x * .618);
  var c = vec3f(0.);
  var f = 1.;
  for (var k = 0; k < 24; k++) {
    let q = i.uv + pas * (f32(k) + g);
    let v = clamp(vue(q) - .35, vec3f(0.), vec3f(8.));
    let pres = (q - a.xy) * vec2f(U.taille.x * U.taille.w, 1.);
    c += v * f * exp(-dot(pres, pres) * 26.);
    f *= .945;
  }
  c *= vec3f(1., .74, .80) * .5 * a.z / 24.;
  // La lueur d'objectif : une fine ligne bleue, à l'horizontale, de part et d'autre de ce qui brille fort.
  for (var k = -6; k <= 6; k++) {
    let v = textureSampleLevel(t1, lin, i.uv + vec2f((f32(k) + g - .5) * .05 * max(U.taille.y * U.taille.z, .6), 0.), 0.).rgb;
    c += max(v - 1.6, vec3f(0.)) * exp(-f32(k * k) * .06) * vec3f(.012, .034, .10);
  }
  return vec4f(c, 1.);
}
fn courbe(x: vec3f) -> vec3f {
  // Les hautes lumières se plient sous le blanc le plus fort de l'écran : 1, ou bien plus sur un écran HDR.
  let blanc = U.reglage.y;
  let y = max(x.r, max(x.g, x.b));
  let debut = .62;
  if (y < debut) { return x; }
  let d = blanc - debut;
  let z = blanc - d * d / (y + d - debut);
  return mix(x * z / y, vec3f(z), 1. - 1. / (.16 * (y - z) + 1.));
}
@fragment fn finir(i: Plein) -> @location(0) vec4f {
  let rapport = U.taille.x * U.taille.w;
  let c0 = i.uv - .5;
  var uv = i.uv;
  let p = surLaBarriere(uv);
  if (U.reglage.z > 0. && U.eclat.x * 15. < length(p)) {
    // L'eau de la barrière : ce qui est derrière ondule.
    let k = p / 16. + .5;
    let e = vec2f(1. / 256., 0.);
    let g = vec2f(textureSampleLevel(onde, lin, k + e.xy, 0.).r - textureSampleLevel(onde, lin, k - e.xy, 0.).r, textureSampleLevel(onde, lin, k + e.yx, 0.).r - textureSampleLevel(onde, lin, k - e.yx, 0.).r);
    uv += vec2f(-g.x, g.y) * .055 * vec2f(1. / max(rapport, 1.), min(rapport, 1.));
  }
  // Un rien de frange colorée vers les bords, et le flou de vitesse.
  let bord = dot(c0, c0);
  let f = c0 * (.0016 + .010 * bord + U.divers.x * .012);
  var c = vec3f(0.);
  if (U.divers.x > .02) {
    for (var k = 0; k < 6; k++) {
      let z = 1. - U.divers.x * .13 * (f32(k) + fract(dot(i.pos.xy, vec2f(.754877, .569840)))) / 6.;
      let q = .5 + (uv - .5) * z;
      c += vec3f(vue(q + f).r, vue(q).g, vue(q - f).b);
    }
    c /= 6.;
  } else {
    c = vec3f(vue(uv + f).r, vue(uv).g, vue(uv - f).b);
  }
  c += barriere(p);
  let lueur = textureSampleLevel(t1, lin, i.uv, 0.).rgb;
  c = mix(c, lueur / 5., .06) + lueur * .010;
  c += textureSampleLevel(t2, lin, i.uv, 0.).rgb;
  c *= U.divers.y * (1. - bord * .9);
  // L'étalonnage : des noirs profonds, des couleurs franches.
  let gris = dot(c, vec3f(.2126, .7152, .0722));
  c = max(mix(vec3f(gris), c, 1.22), vec3f(0.));
  c *= smoothstep(-.02, .22, gris) * .55 + .45;
  c = c * (1. + U.eclat.z * 3.) + vec3f(.75, .9, 1.) * U.eclat.z * 1.1;
  c = courbe(c);
  c = select(1.055 * pow(max(c, vec3f(.0031308)), vec3f(1. / 2.4)) - .055, c * 12.92, c < vec3f(.0031308));
  let g = hasard(u32(i.pos.x) + u32(i.pos.y) * 4096u + u32(U.reglage.x) * 16777u);
  return vec4f(c + (g.x + g.y - 1.) * .011, 1.);
}
