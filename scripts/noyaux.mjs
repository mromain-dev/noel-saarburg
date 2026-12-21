/**
 * Compile les noyaux du jeu (src/noyaux/*.c) en WebAssembly, avec clang et wasm-ld (paquets « clang » et « lld » d'une distribution
 * Linux), et range chacun en texte dans src/noyaux/<nom>.wasm.ts : le jeu n'a pas de fichier de plus à aller chercher.
 * À relancer après avoir retouché un noyau : npm run noyaux
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dossier = fileURLToPath(new URL('../src/noyaux/', import.meta.url));
const options = ['--target=wasm32', '-O3', '-msimd128', '-mbulk-memory', '-mnontrapping-fptoint', '-fno-math-errno', '-nostdlib', '-Wall', '-Wextra', '-Werror', '-Wl,--no-entry', '-Wl,--strip-all', '-Wl,--import-memory', '-Wl,-z,stack-size=16384'];
const travail = mkdtempSync(join(tmpdir(), 'noyaux-'));
try {
  for (const source of readdirSync(dossier).filter((f) => f.endsWith('.c'))) {
    const nom = source.slice(0, -2);
    const sortie = join(travail, `${nom}.wasm`);
    execFileSync('clang', [...options, '-o', sortie, join(dossier, source)], { stdio: 'inherit' });
    const octets = readFileSync(sortie);
    // L'empreinte du fichier C : un test vérifie que le noyau rangé est bien celui de sa source (tests/noyaux.test.ts).
    const empreinte = createHash('sha256').update(readFileSync(join(dossier, source))).digest('hex').slice(0, 16);
    const texte = octets.toString('base64');
    writeFileSync(join(dossier, `${nom}.wasm.ts`), `// Écrit par « npm run noyaux » d'après src/noyaux/${source} : ne pas retoucher à la main. ${octets.length} octets de WebAssembly.\n// Source : ${empreinte}\nexport const NOYAU_${nom.toUpperCase()} =\n  '${texte}';\n`);
    console.log(`${source} : ${octets.length} octets`);
  }
} finally {
  rmSync(travail, { recursive: true });
}
