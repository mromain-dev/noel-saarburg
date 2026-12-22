// La recette (PLAN_NOEL.md, session N11) : le vrai jeu, joué de bout en bout dans un navigateur sans fenêtre.
//
//   npm run build && npm run recette                 # le jeu compilé (dist/), sur PC puis en téléphone
//   npm run recette -- --publie                       # le jeu publié sur GitHub Pages
//   npm run recette -- --appareil pc                  # pc, telephone, ou tous (par défaut)
//   npm run recette -- --adresse http://localhost:5173/   # un serveur déjà lancé (npm run dev)
//   npm run recette -- --3d --appareil pc             # les effets de la puce graphique allumés, sur une puce simulée (lente : ne pas juger la vitesse)
//
// Le script part d'une partie neuve : le studio, l'intro, l'écran titre, la bouteille, puis tout le fil de Noël,
// la ville, la route, les étangs, la plaine, le vol, la notice d'avant chacun, chaque passage, jusqu'au générique et au retour à l'écran titre.
// Sur chaque écran, il regarde quelques secondes : le temps de calcul de chaque image (la logique et le dessin),
// les images par seconde, les couleurs par ligne à l'écran, les erreurs. Puis il finit l'écran comme le ferait
// le joueur (un appui), ou, pour une épreuve, en posant son état à la fin : la fin de l'épreuve, son passage
// et l'écran suivant se jouent alors pour de vrai. Qu'une épreuve se finisse en jouant, ce sont ses pilotes
// de test qui le prouvent (npm test).
//
// En téléphone : l'écran et le doigt d'un Pixel 7, le processeur ralenti quatre fois (un Android moyen).
// Le rapport et une capture de chaque écran : essais/recette/.
//
// Demande Playwright et son Chromium (déjà là dans les sessions de Claude ; ailleurs : npx playwright install chromium).

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import { COULEURS_MAX, H, W } from '../src/config.ts';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright') as typeof import('playwright');
type Page = import('playwright').Page;

const PUBLIE = 'https://mromain-dev.github.io/noel-saarburg/';
const SORTIE = 'essais/recette';
/** Les secondes de mesure sur chaque écran. */
const MESURE = 5;
/** Au-delà, un écran qui ne finit pas est une erreur. */
const PATIENCE = 120;
/** La durée du temps du ciel, dans le vol (DUREE.ciel, src/evasion/vol/vagues.ts, qui ne se charge pas seul dans Node). */
const DUREE_DU_CIEL = 2000;
/** Le budget d'une image : un pas de 1/50 de seconde. */
const BUDGET = 20;

const args = process.argv.slice(2);
const valeur = (nom: string) => {
  const i = args.indexOf(nom);
  return i >= 0 ? args[i + 1] : undefined;
};
const appareils = (valeur('--appareil') ?? 'tous') === 'tous' ? ['pc', 'telephone'] : [valeur('--appareil')!];

/** Les effets de la puce graphique (PLAN_3D.md) : allumés de force, sur la puce simulée de Chromium. Sans cette option, le jeu se joue sans eux. */
const AVEC_LA_3D = args.includes('--3d');
const PUCE_SIMULEE = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan', '--disable-gpu-watchdog'];
/** Ceux qui doivent se voir, par le nom de leur image (src/scenes/devant3d.ts). */
const EFFETS = ['passage-3d', 'ville-3d', 'route-3d', 'vol-3d'];

interface Mesure {
  ecran: string;
  appareil: string;
  /** Le temps de calcul d'une image, en millisecondes : moyenne, 95 % des images en dessous, la pire. */
  moyenne: number;
  p95: number;
  pire: number;
  /** Les images affichées par seconde. */
  ips: number;
  /** Le plus de couleurs sur une ligne de l'écran, effets compris. */
  couleurs: number;
  capture: string;
}

const mesures: Mesure[] = [];
const erreurs: string[] = [];

function lancerLeServeur(): { adresse: string; serveur: ChildProcess | null } {
  const adresse = valeur('--adresse');
  if (adresse) return { adresse, serveur: null };
  if (args.includes('--publie')) return { adresse: PUBLIE, serveur: null };
  if (!existsSync('dist/index.html')) throw new Error('Pas de dist/ : lancer d’abord npm run build.');
  // Vite lancé directement, sans passer par npx : arrêter npx laissait le serveur ouvert, et la recette suivante était refusée.
  const serveur = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore' });
  return { adresse: 'http://localhost:4173/', serveur };
}

/** Dans la page : chaque écran du jeu compte le temps de son `update`, et la page compte ses images. */
function installerLaMesure(): void {
  const w = window as unknown as Record<string, any>;
  const jeu = w.__game;
  const m = { calculs: [] as number[], images: 0, depuis: performance.now(), effets: new Set<string>() };
  w.__recette = m;
  for (const s of jeu.scene.scenes) {
    const update = s.update;
    s.update = function (t: number, d: number) {
      const a = performance.now();
      update.call(this, t, d);
      m.calculs.push(performance.now() - a);
    };
  }
  const boucle = () => {
    m.images++;
    for (const s of jeu.scene.getScenes(true)) for (const o of s.children.list) if (o.visible && o.texture?.key.endsWith('-3d')) m.effets.add(o.texture.key);
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
}

/** Dans la page : l'écran en cours, avec ce qui le distingue (l'étape de la route, les deux bouts d'un passage). */
function ecranEnCours(): string | null {
  const jeu = (window as unknown as Record<string, any>).__game;
  if (!jeu) return null;
  const actives = jeu.scene.getScenes(true).filter((s: any) => s.sys.settings.key !== 'boot');
  if (actives.length === 0) return null;
  const s = actives[actives.length - 1];
  const cle: string = s.sys.settings.key;
  if (cle === 'route') return `route-${(s.etat?.etape ?? 0) + 1}`;
  if (cle === 'passage') return `passage ${s.de} → ${s.vers}`;
  // La notice d'avant chaque épreuve (src/notice/) : un appui la passe, comme le ferait le joueur.
  if (cle === 'notice') return `notice ${s.halte}`;
  return cle;
}

/** Dans la page : finit l'épreuve en cours en posant son état à la fin. Rend false si l'écran attend un appui. */
function finirLEpreuve(duree: { ciel: number }): boolean {
  const jeu = (window as unknown as Record<string, any>).__game;
  const s = jeu.scene.getScenes(true).filter((x: any) => x.sys.settings.key !== 'boot').at(-1);
  const e = s?.etat;
  switch (s?.sys.settings.key) {
    case 'ville':
    case 'route':
    case 'plaine':
      if (e.mode !== 'fini') e.mode = 'fini';
      return true;
    case 'etangs':
      e.fini = true;
      return true;
    case 'evasion':
      if (e.mode !== 'fini') {
        e.temps = 'ciel';
        e.pasDuTemps = duree.ciel;
        e.mode = 'fini';
      }
      return true;
    default:
      return false;
  }
}

/** Le plus de couleurs sur une ligne, dans la capture du canevas ramenée à 456 × 256. */
function couleursParLigne(png: PNG): number {
  const k = png.width / W;
  let plus = 0;
  for (let y = 0; y < H; y++) {
    const ligne = new Set<number>();
    const sy = Math.min(png.height - 1, Math.floor((y + 0.5) * k));
    for (let x = 0; x < W; x++) {
      const i = (sy * png.width + Math.min(png.width - 1, Math.floor((x + 0.5) * k))) * 4;
      ligne.add((png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2]);
    }
    plus = Math.max(plus, ligne.size);
  }
  return plus;
}

/** `titre` : le nom de la mesure, quand elle ne porte que sur un moment de l'écran (la lettre, dans la bouteille). */
async function mesurer(page: Page, ecran: string, appareil: string, titre = ecran): Promise<void> {
  const nom = `${appareil}-${String(mesures.filter((x) => x.appareil === appareil).length + 1).padStart(2, '0')}-${titre.replace(/[^a-z0-9-]+/gi, '_')}.png`;
  const image = await page.locator('canvas').first().screenshot({ path: `${SORTIE}/${nom}` });
  await page.evaluate(() => {
    const m = (window as unknown as Record<string, any>).__recette;
    m.calculs.length = 0;
    m.images = 0;
    m.depuis = performance.now();
  });
  // Sur la route, le pied au plancher : la mesure se fait en roulant.
  const route = ecran.startsWith('route-');
  if (route) await page.keyboard.down('ArrowUp');
  // La mesure s'arrête plus tôt si l'écran s'en va (un passage court).
  for (let t = 0; t < MESURE * 1000 && (await page.evaluate(ecranEnCours)) === ecran; t += 250) await page.waitForTimeout(250);
  if (route) await page.keyboard.up('ArrowUp');
  const { calculs, ips } = await page.evaluate(() => {
    const m = (window as unknown as Record<string, any>).__recette;
    return { calculs: [...m.calculs] as number[], ips: (m.images * 1000) / (performance.now() - m.depuis) };
  });
  const tries = [...calculs].sort((a, b) => a - b);
  const mesure: Mesure = {
    ecran: titre,
    appareil,
    moyenne: tries.reduce((a, b) => a + b, 0) / Math.max(1, tries.length),
    p95: tries[Math.floor(tries.length * 0.95)] ?? 0,
    pire: tries.at(-1) ?? 0,
    ips,
    couleurs: couleursParLigne(PNG.sync.read(image)),
    capture: nom,
  };
  mesures.push(mesure);
  console.log(
    `  ${titre.padEnd(28)} ${mesure.moyenne.toFixed(1).padStart(5)} ms  (95 % : ${mesure.p95.toFixed(1)}, pire : ${mesure.pire.toFixed(1)})  ${ips.toFixed(0)} images/s  ${mesure.couleurs} couleurs`,
  );
}

async function jouer(adresse: string, appareil: string): Promise<void> {
  console.log(`\n${appareil === 'pc' ? 'PC' : 'Téléphone'} : ${adresse}`);
  const navigateur = await chromium.launch({ args: AVEC_LA_3D ? PUCE_SIMULEE : [] });
  const contexte = await navigateur.newContext(appareil === 'pc' ? { viewport: { width: 1368, height: 768 } } : { ...devices['Pixel 7'] });
  const page = await contexte.newPage();
  const noter = (texte: string) => {
    const ligne = `[${appareil}] ${texte}`;
    if (!erreurs.includes(ligne)) erreurs.push(ligne);
    console.log(`  ERREUR ${texte}`);
  };
  page.on('pageerror', (e) => noter(`page : ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') noter(`console : ${m.text().slice(0, 300)}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) noter(`fichier ${r.status()} : ${r.url()}`);
  });
  if (appareil === 'telephone') {
    const cdp = await contexte.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  // Une partie neuve.
  const test = new URL(adresse);
  test.searchParams.set('test', '');
  if (AVEC_LA_3D) test.searchParams.set('3d', 'oui');
  await page.goto(test.toString().replace('test=', 'test'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => (window as unknown as Record<string, any>).__game?.scene?.scenes?.length > 0);
  await page.evaluate(installerLaMesure);

  const vus = new Set<string>();
  let fini = false;
  while (!fini) {
    const ecran = await page.evaluate(ecranEnCours);
    if (!ecran || vus.has(ecran)) {
      if (ecran === 'menu' && vus.has('generique')) fini = true;
      await page.waitForTimeout(200);
      continue;
    }
    vus.add(ecran);
    // Le temps qu'il s'installe (un passage vers la route : la cloche passée, le regard commencé), puis la capture et la mesure.
    await page.waitForTimeout(ecran.startsWith('passage') && ecran.includes('→ route') ? 2200 : 1500);
    if ((await page.evaluate(ecranEnCours)) !== ecran) continue;
    await mesurer(page, ecran, appareil);
    // La bouteille : sa lettre, trois plans plus loin, est le moment le plus long de l'intro (et fut le plus lent du jeu).
    if (ecran === 'bouteille') {
      for (let k = 0; k < 3; k++) {
        await page.keyboard.press('Enter');
        await page.waitForTimeout(700);
      }
      if ((await page.evaluate(ecranEnCours)) === ecran) await mesurer(page, ecran, appareil, 'bouteille, la lettre');
    }
    if (ecran === 'menu' && vus.has('generique')) break;
    // Le finir : un appui par seconde, ou l'état de l'épreuve posé à la fin.
    const debut = Date.now();
    while ((await page.evaluate(ecranEnCours)) === ecran) {
      if (Date.now() - debut > PATIENCE * 1000) {
        noter(`${ecran} ne finit pas en ${PATIENCE} s`);
        fini = true;
        break;
      }
      if (!(await page.evaluate(finirLEpreuve, { ciel: DUREE_DU_CIEL }))) await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
    }
  }
  const attendus = ['notice ville', 'notice route-1', 'notice etangs', 'notice route-4', 'notice plaine', 'notice route-5', 'notice evasion', 'ville', 'route-1', 'etangs', 'route-4', 'plaine', 'route-5', 'evasion', 'generique'];
  for (const a of attendus) if (!vus.has(a)) noter(`l'écran ${a} n'a pas été vu`);
  if (AVEC_LA_3D) {
    const effets = await page.evaluate(() => [...(window as unknown as Record<string, any>).__recette.effets] as string[]);
    console.log(`  Effets vus : ${effets.join(', ')}`);
    for (const a of EFFETS) if (!effets.includes(a)) noter(`l'effet ${a} ne s'est pas vu`);
  }
  await navigateur.close();
}

function rapport(adresse: string): string {
  const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const lignes = [
    `# La recette du ${date}`,
    '',
    `Jeu : ${adresse}`,
    '',
    `Temps de calcul d'une image (la logique et le dessin), en millisecondes ; le budget est de ${BUDGET} ms (un pas de 1/50 de seconde).`,
    `Couleurs : le plus sur une ligne de l'écran, effets compris (le pixel art seul est compté par npm test, ${COULEURS_MAX} au plus).`,
    '',
    '| Appareil | Écran | Moyenne | 95 % | Pire | Images/s | Couleurs | Capture |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
    ...mesures.map(
      (m) =>
        `| ${m.appareil} | ${m.ecran} | ${m.moyenne.toFixed(1)} | ${m.p95.toFixed(1)} | ${m.pire.toFixed(1)} | ${m.ips.toFixed(0)} | ${m.couleurs} | ${m.capture} |`,
    ),
    '',
    erreurs.length === 0 ? 'Aucune erreur.' : `## Erreurs\n\n${erreurs.map((e) => `- ${e}`).join('\n')}`,
    '',
  ];
  return lignes.join('\n');
}

const { adresse, serveur } = lancerLeServeur();
mkdirSync(SORTIE, { recursive: true });
try {
  if (serveur) await new Promise((r) => setTimeout(r, 3000));
  // Le port déjà pris, le serveur ne part pas : la recette mesurerait alors, sans le dire, le jeu d'un autre dossier.
  if (serveur && serveur.exitCode !== null) throw new Error('Le port 4173 est pris : un autre serveur y tourne. L’arrêter, ou donner une adresse (--adresse).');
  for (const appareil of appareils) await jouer(adresse, appareil);
} finally {
  serveur?.kill();
}
writeFileSync(`${SORTIE}/rapport.md`, rapport(adresse));
const tropLents = mesures.filter((m) => m.p95 > BUDGET);
console.log(`\nRapport : ${SORTIE}/rapport.md`);
console.log(erreurs.length === 0 ? 'Aucune erreur.' : `${erreurs.length} erreur(s).`);
if (tropLents.length) console.log(`Au-dessus du budget (95 % > ${BUDGET} ms) : ${tropLents.map((m) => `${m.appareil} ${m.ecran}`).join(', ')}`);
process.exit(erreurs.length === 0 ? 0 : 1);
