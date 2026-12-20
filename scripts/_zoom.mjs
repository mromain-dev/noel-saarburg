import { PNG } from 'pngjs';
import fs from 'fs';
const [sortie, z, ...fichiers] = process.argv.slice(2);
const k = Number(z);
const imgs = fichiers.map((f) => PNG.sync.read(fs.readFileSync(f)));
const lmax = Math.max(...imgs.map((i) => i.width)), htot = imgs.reduce((s, i) => s + i.height + 2, 0);
const out = new PNG({ width: lmax * k, height: htot * k });
for (let i = 0; i < out.data.length; i += 4) { out.data[i] = 60; out.data[i + 1] = 60; out.data[i + 2] = 80; out.data[i + 3] = 255; }
let oy = 0;
for (const im of imgs) {
  for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
    const i = (y * im.width + x) * 4; if (im.data[i + 3] < 128) continue;
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const j = (((oy + y) * k + a) * out.width + x * k + b) * 4; out.data[j] = im.data[i]; out.data[j + 1] = im.data[i + 1]; out.data[j + 2] = im.data[i + 2]; out.data[j + 3] = 255; }
  }
  oy += im.height + 2;
}
fs.writeFileSync(sortie, PNG.sync.write(out));
