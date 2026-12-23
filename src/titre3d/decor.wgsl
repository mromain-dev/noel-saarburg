// Le décor d'un jeu, en gros pixels : des formes en polygones, et des points et des traits de lumière (decor.ts).
// Se lit à la suite de commun.wgsl et de objets.wgsl : il en reprend la pose des objets, les lutins et les traits.
@group(0) @binding(9) var<storage, read> matieres: array<vec4f>;
struct Lueur { a: vec4f, b: vec4f, c: vec4f }
@group(0) @binding(10) var<storage, read> lueurs: array<Lueur>;

struct S { @builtin(position) pos: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) q: vec2u }
@vertex fn vsSolide(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: f32, @builtin(instance_index) i: u32) -> S {
  let m = poser(i, p);
  return S(projeter(m), m, tourner(i, n), vec2u(u32(k + .5), i));
}
@fragment fn fsSolide(i: S) -> @location(0) vec4f {
  let a = matieres[i.q.x];
  let voile = lettres[i.q.y].d.x;
  let v = normalize(U.cam.xyz - i.m);
  // Une face se voit des deux côtés : sa normale se tourne vers nous.
  var n = normalize(i.n);
  n = n * select(-1., 1., dot(n, v) > 0.);
  let nv = saturate(dot(n, v));
  // Une lampe chaude, en haut, de notre côté ; le bleu du ciel au-dessus, le violet de la nébuleuse en dessous.
  let cle = saturate(dot(n, normalize(vec3f(-.35, .75, .65))));
  var c = a.rgb * (vec3f(1.5, 1.36, 1.15) * cle + mix(vec3f(.26, .12, .42), vec3f(.30, .40, .72), n.y * .5 + .5) * .62);
  let r = reflect(-v, n);
  c += (chrome(r) * .22 * a.rgb + vec3f(1.6, 1.5, 1.3) * pow(saturate(dot(r, normalize(vec3f(-.35, .75, .65)))), 22.)) * a.w * step(a.w, .99);
  // Le soleil est derrière : un liseré clair sur les bords qui le regardent.
  let s = normalize(U.soleil.xyz - i.m);
  c += vec3f(1., .78, .72) * pow(1. - nv, 3.) * saturate(dot(n, s) + .55) * .55 * saturate(U.soleil.w + .3);
  c = select(c, a.rgb * a.w, a.w >= 1.);
  return vec4f(mix(c, vec3f(.085, .06, .24), voile), 1.);
}

// Le cerne : la même forme, décalée d'un pixel dans quatre sens, un peu en retrait. Elle se détache de tout.
@vertex fn vsCerne(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: f32, @builtin(instance_index) j: u32) -> Q {
  let i = j / 4u;
  let o = vec2f(select(0., 1., (j & 2u) == 0u), select(1., 0., (j & 2u) == 0u)) * select(-1., 1., (j & 1u) == 0u);
  let q = projeter(poser(i, p));
  return Q(vec4f(q.xy + o * 2. * U.taille.zw * q.w, q.z * .985, q.w), mix(vec3f(.004, .002, .022), vec3f(.085, .06, .24), lettres[i].d.x) );
}

@vertex fn vsPoint(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> E {
  let l = lueurs[i];
  let a = projeter(l.a.xyz);
  if (a.w < .3) { return lutin(RIEN, 0., v, vec3f(0.), 0.); }
  let n = select(-l.a.w, clamp(round(l.a.w * U.taille.y * .5 / a.w / U.haut.w), 1., 40.), l.a.w > 0.);
  // Une croix a un côté impair : sa branche tombe juste.
  return lutin(a, select(n, floor(n * .5) * 2. + 3., l.b.w < 0.), v, l.c.rgb, l.b.w);
}
@vertex fn vsRai(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Q {
  let l = lueurs[i];
  return filer(projeter(l.a.xyz), projeter(l.b.xyz), v, l.c.rgb);
}
