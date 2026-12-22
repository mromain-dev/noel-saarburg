import { Moteur } from './moteur';
import { Qualite } from './qualite';
import { Son } from './son';
import { borner } from './choregraphie';
import { H, W } from '../config';
import { PIXEL } from './mode';

/**
 * La page de la séquence titre en trois dimensions (titre-3d.html), et de sa version en gros pixels (titre-pixel.html). Un appui lance la séquence, un autre la rejoue ;
 * le doigt qui glisse tourne autour du logo. `#mesure` dans l'adresse montre la cadence.
 */

const el = (id: string) => document.getElementById(id)!;
const toile = el('toile') as HTMLCanvasElement;
/** Au-delà, l'œil ne voit plus de différence et la puce chauffe. */
const PIXELS_MAX = 3.3e6;

async function demarrer(): Promise<void> {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const essai = new URLSearchParams(location.search).has('test');
  const cadrer = () => {
    const { clientWidth: l, clientHeight: h } = toile;
    // En gros pixels, la toile a tous les pixels de l'écran : les carrés y tombent juste.
    const d = PIXEL ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 3, Math.sqrt(PIXELS_MAX / Math.max(1, l * h)));
    toile.width = Math.max(1, Math.round(l * d));
    toile.height = Math.max(1, Math.round(h * d));
  };
  cadrer();
  // `#sdr` dans l'adresse : sans les blancs plus clairs que le blanc, pour comparer.
  const m = await Moteur.ouvrir(toile, { calme, hdr: !PIXEL && location.hash !== '#sdr' });
  addEventListener('resize', cadrer);
  m.device.lost.then(() => {
    // La puce reprise par le téléphone : on recommence, sauf si cela vient d'arriver au chargement.
    if (performance.now() > 15000) location.reload();
    else document.body.className = 'sans';
  });
  if (essai) {
    // Les essais mènent eux-mêmes la scène, instant par instant.
    Object.assign(window, { __m: m, __Son: Son });
    return;
  }

  const son = new Son();
  // En gros pixels, la définition ne bouge pas : 456 × 256, c'est déjà léger.
  const qualite = PIXEL ? null : new Qualite();
  do {
    if (qualite) m.echelle = qualite.echelle;
    await m.echauffer();
  } while (qualite?.etalonner(await m.echauffer()));
  m.recommencer(-1);
  let parti = false;
  let t = -1;
  let avant = 0;
  let images = 0;
  const cible: [number, number] = [0, 0];
  const lancer = async () => {
    document.body.className = 'part';
    parti = true;
    await son.lancer().catch(() => undefined);
    m.recommencer((t = 0));
    cible[0] = cible[1] = 0;
  };

  // Un doigt qui glisse tourne autour du logo ; un appui franc lance ou rejoue.
  let prise: { x: number; y: number; loin: number } | null = null;
  toile.addEventListener('pointerdown', (e) => {
    toile.setPointerCapture(e.pointerId);
    prise = { x: e.clientX, y: e.clientY, loin: 0 };
  });
  toile.addEventListener('pointermove', (e) => {
    if (!prise) return;
    const [dx, dy] = [e.clientX - prise.x, e.clientY - prise.y];
    prise = { x: e.clientX, y: e.clientY, loin: prise.loin + Math.hypot(dx, dy) };
    cible[0] = borner(cible[0] - dx * 0.35, -75, 75);
    cible[1] = borner(cible[1] + dy * 0.3, -40, 40);
  });
  const lacher = () => (prise = null);
  toile.addEventListener('pointercancel', lacher);
  toile.addEventListener('pointerup', () => {
    if (prise && prise.loin < 12) void lancer();
    lacher();
  });
  addEventListener('keydown', (e) => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) void lancer();
  });
  document.addEventListener('visibilitychange', () => {
    avant = 0;
    son.pause(document.hidden);
  });

  const mesure = location.hash === '#mesure' ? el('mesure') : null;
  let lisse = 16.7;
  let travail = 0;
  const image = (maintenant: number) => {
    requestAnimationFrame(image);
    const ecart = avant ? maintenant - avant : 16.7;
    avant = maintenant;
    const dt = Math.min(0.05, ecart / 1000);
    if (parti) {
      son.nourrir();
      t += dt;
      // La musique mène : l'image la rejoint en douceur, ou d'un coup si elle est loin.
      const p = son.position();
      if (p !== null) t = Math.abs(p - t) > 0.1 ? Math.max(0, p) : t + (p - t) * 0.06;
      if (t > 19) document.body.className = 'pose';
    }
    // Le doigt lâché, le logo revient de lui-même.
    for (const k of [0, 1] as const) {
      if (!prise) cible[k] *= Math.exp(-dt * 0.7);
      m.doigt[k] += (cible[k] - m.doigt[k]) * (1 - Math.exp(-dt * 9));
    }
    if (qualite?.image(ecart)) m.echelle = qualite.echelle;
    m.avancer(t, dt);
    if (++images % 5 === 0) {
      const d = performance.now();
      void m.device.queue.onSubmittedWorkDone().then(() => {
        travail = performance.now() - d;
        qualite?.mesurer(travail);
      });
    }
    if (mesure) {
      lisse += (ecart - lisse) * 0.05;
      mesure.textContent = `${(1000 / lisse).toFixed(0)} images/s · puce ${travail.toFixed(1)} ms · scène ${PIXEL ? W : Math.round(toile.width * m.echelle)} × ${PIXEL ? H : Math.round(toile.height * m.echelle)}${m.hdr ? ' · HDR' : ''}`;
    }
  };
  document.body.className = 'pret';
  requestAnimationFrame(image);
}

demarrer().catch((e: Error) => {
  // Sans WebGPU (avant iOS 26), la séquence d'origine reste là.
  document.body.className = 'sans';
  console.error(e);
});
