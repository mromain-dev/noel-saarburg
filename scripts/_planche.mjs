// Assemble des captures en une planche (2 colonnes), pour les regarder d'un coup.
import { PNG } from 'pngjs';
import fs from 'fs';
const [sortie, ...fichiers] = process.argv.slice(2);
const imgs = fichiers.map((f) => PNG.sync.read(fs.readFileSync(f)));
const cols = 2, l = 456, h = 256, m = 4;
const rows = Math.ceil(imgs.length / cols);
const out = new PNG({ width: cols * (l + m), height: rows * (h + m) });
out.data.fill(40);
imgs.forEach((im, k) => {
  const ox = (k % cols) * (l + m), oy = Math.floor(k / cols) * (h + m);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const i = (y * im.width + x) * 4, j = ((oy + y) * out.width + ox + x) * 4;
    for (let c = 0; c < 4; c++) out.data[j + c] = im.data[i + c];
  }
});
fs.writeFileSync(sortie, PNG.sync.write(out));
