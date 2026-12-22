// Range la musique du studio dans src/titre3d/partition.json, pour la séquence titre en trois dimensions.
// Usage : node --no-warnings scripts/titre-3d-musique.ts   (après une retouche de src/music/studio.ts)
// Les vrais sons du thème, en quatre bits ; ceux que le code sait calculer (basse, nappe, souffle, arpège, accord de
// guitare) ne sont pas rangés : la page les refait à l'ouverture. Les motifs se répètent beaucoup : ils passent en plus
// par la compression du navigateur (deflate).

import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { deflateRawSync } from 'node:zlib';

// Les modules de la page s'écrivent sans extension, comme le reste du jeu : Node a besoin de la retrouver.
registerHooks({
  resolve: (nom, contexte, suite) => suite(/^\.{1,2}\/.*\/[^./]+$|^\.\/[^./]+$/.test(nom) ? `${nom}.ts` : nom, contexte),
});
const { serrer, desserrer, serrerLesMotifs } = await import('../src/titre3d/compacte.ts');
const { encodePatterns } = await import('../src/audio/mod/format.ts');
const { disquette } = await import('../src/audio/mod/disquettes.ts');
const { themeDuStudio } = await import('../src/music/studio.ts');

const CALCULES = ['basse galop', 'nappe', 'souffle', 'arpege'];
const base64 = (o: Uint8Array) => Buffer.from(o).toString('base64');
const morceau = themeDuStudio();
let total = 0;
const sons = morceau.samples.map((s) => {
  if (CALCULES.includes(s.name)) return { nom: s.name, volume: s.volume };
  const accord = s.name === 'accord ElecGuitar';
  const source = accord ? disquette('st-02/ElecGuitar', 64, { boucle: true }) : s;
  // Le chœur, le plus long, se range une valeur sur deux.
  const saut = s.name === 'choeur' ? 2 : 1;
  const data = Float32Array.from({ length: Math.floor(source.data.length / saut) }, (_, i) => (saut === 1 ? source.data[i] : (source.data[2 * i] + source.data[2 * i + 1]) / 2));
  // Le cuivre et la guitare portent le thème : ils gardent leurs huit bits.
  const brut = accord || s.name === 'HallBrass';
  const serre = brut ? new Uint8Array(source.data) : serrer(data);
  const relu = brut ? data : desserrer(serre, data.length);
  const [signal, bruit] = data.reduce(([a, b], v, i) => [a + v * v, b + (v - relu[i]) ** 2], [0, 0]);
  total += serre.length;
  console.log(`${s.name.padEnd(18)} ${String(data.length).padStart(6)} valeurs, ${(10 * Math.log10(signal / bruit)).toFixed(1)} dB au-dessus du bruit`);
  return { nom: s.name, volume: s.volume, n: data.length, boucle: [source.loopStart, source.loopLength], saut: brut ? 0 : saut, data: base64(serre) };
});
const motifs = encodePatterns(morceau);
const serres = deflateRawSync(serrerLesMotifs(motifs), { level: 9 });
writeFileSync(
  new URL('../src/titre3d/partition.json', import.meta.url),
  `${JSON.stringify({ ordre: morceau.order, reprise: morceau.restart, nombre: motifs.length / 1024, motifs: base64(serres), sons })}\n`,
);
console.log(`sons : ${total} octets ; motifs : ${serres.length} octets`);
