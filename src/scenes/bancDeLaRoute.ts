import { valables } from './memoireDuBanc';
import { METEOS, type Meteo } from '../route/meteo';
import { REGLAGES_DU_JEU, type ReglagesDuRendu } from '../route/rendu';

/**
 * Le banc de la route : des interrupteurs par-dessus la course, pour juger à l'œil la lumière (le soleil, les phares,
 * les lampes du tunnel et des villages), le brouillard, et l'heure, dans le vrai jeu, avec le temps de calcul de l'image.
 * Il ne s'ouvre qu'avec l'adresse « ?banc#route » ; « &lumiere=soleil,phares » n'allume que celles-là, « &heure=0.5 » impose la nuit,
 * « &meteo=brouillard » impose un temps (l'adresse le fait aussi sans le banc).
 * Les réglages se gardent d'une visite à l'autre (dans le navigateur).
 */

type Interrupteur = 'soleil' | 'phares' | 'lampes' | 'brouillard' | 'meteo' | 'ombre';
const INTERRUPTEURS: readonly { cle: Interrupteur; nom: string; aide: string }[] = [
  { cle: 'soleil', nom: 'Soleil', aide: 'le soleil, ou la lune, éclaire un côté de ce qui est debout ; l’autre passe à l’ombre' },
  { cle: 'phares', nom: 'Phares', aide: 'la nuit et dans le tunnel, l’éventail des phares devant la voiture (jaunes avant 1993)' },
  { cle: 'lampes', nom: 'Lampes', aide: 'les lampes orange du tunnel, et la nuit les lampadaires des villages' },
  { cle: 'brouillard', nom: 'Brouillard', aide: 'l’air au loin se fond dans le ciel, par paliers' },
  { cle: 'meteo', nom: 'Météo', aide: 'les flocons, le ciel couvert, la route qui blanchit, les plaques de verglas, les faisceaux dans le brouillard' },
  { cle: 'ombre', nom: 'Ombre', aide: 'l’ombre douce sous la voiture de Peter, qui la pose sur la route' },
];

/** Les noms des temps, pour le banc. */
const NOMS_DES_TEMPS: Record<Meteo, string> = {
  eclaircie: 'Éclaircie',
  neige: 'Neige',
  'grosse-neige': 'Grosse neige',
  brouillard: 'Brouillard',
  verglas: 'Verglas',
  vent: 'Vent',
};

/** Le temps imposé par le banc : le lire, l'imposer (null : celui de la course). */
export interface TempsDuBanc {
  lire: () => Meteo | null;
  imposer: (m: Meteo | null) => void;
}

/** Les repères de l'horloge, pour lire le curseur. */
const MOMENTS = ['jour', 'soir', 'nuit', 'aube', 'jour', 'soir', 'nuit'];

const MEMOIRE = 'banc-de-la-route';

const STYLE = `
#banc-route{position:fixed;left:8px;bottom:8px;z-index:10;max-width:min(360px,calc(100vw - 16px));max-height:48vh;overflow:auto;
  background:rgba(17,0,68,.92);color:#eeeeff;border:1px solid #3b2f9e;border-radius:8px;padding:10px 12px;
  font:14px/1.35 system-ui,sans-serif;display:grid;gap:8px}
#banc-route h2{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:8px}
#banc-route .puces{display:flex;flex-wrap:wrap;gap:6px}
#banc-route button{font:600 14px/1 system-ui,sans-serif;min-height:40px;padding:0 10px;border-radius:6px;border:1px solid #3b2f9e;
  background:#120a4a;color:#eeeeff;cursor:pointer;touch-action:manipulation}
#banc-route button[aria-pressed=true]{background:#ffcc33;color:#2a1700;border-color:#ffcc33}
#banc-route button:focus-visible,#banc-route input:focus-visible{outline:3px solid #44ccbb;outline-offset:2px}
#banc-route label{display:grid;grid-template-columns:1fr auto;gap:0 8px}
#banc-route input[type=range]{grid-column:1/-1;width:100%;accent-color:#ffcc33;margin:0;height:28px}
#banc-route .ms{color:#ffcc33;font-weight:600;font-variant-numeric:tabular-nums}
#banc-route ul{margin:0;padding-left:1.1em;color:#bdb7ec;font-size:13px}
#banc-route[data-replie=true] .corps{display:none}
#banc-route .corps{display:grid;gap:8px}
`;

/** Le nom de l'heure : le repère le plus proche, ou « entre » deux repères. */
export function nomDeLHeure(heure: number): string {
  const q = heure * 4;
  const i = Math.round(q);
  if (Math.abs(q - i) < 0.13) return MOMENTS[Math.max(0, Math.min(MOMENTS.length - 1, i))];
  const a = Math.max(0, Math.min(MOMENTS.length - 1, Math.floor(q)));
  return `entre ${MOMENTS[a]} et ${MOMENTS[Math.min(MOMENTS.length - 1, a + 1)]}`;
}

/**
 * Ouvre le banc ; `mesure` rend le temps moyen de calcul d'une image, en millisecondes ; `heureDeLaCourse` celle de la course.
 * Rend de quoi le fermer.
 */
export function ouvrirLeBancDeLaRoute(
  reglages: ReglagesDuRendu,
  mesure: () => number,
  heureDeLaCourse: () => number,
  adresse: string,
  temps?: TempsDuBanc,
): () => void {
  // Les réglages gardés, puis ceux de l'adresse.
  try {
    const lu = JSON.parse(localStorage.getItem(MEMOIRE) ?? 'null') as Record<string, unknown> | null;
    // Seules les valeurs du bon genre comptent : une mémoire abîmée ne casse pas le banc.
    if (lu && typeof lu === 'object') Object.assign(reglages, REGLAGES_DU_JEU, valables(lu, REGLAGES_DU_JEU));
    // L'heure : rien (celle de la course) ou un nombre, borné.
    const h = lu?.heure;
    if (typeof h === 'number' && Number.isFinite(h)) reglages.heure = Math.max(0, Math.min(1.5, h));
  } catch {
    // Sans mémoire, le banc marche quand même.
  }
  const params = new URLSearchParams(adresse);
  const demande = params.get('lumiere');
  if (demande !== null) {
    const allumes = new Set(demande.split(','));
    for (const { cle } of INTERRUPTEURS) reglages[cle] = allumes.has(cle) || allumes.has('tout');
  }
  const heure = params.get('heure');
  if (heure !== null && Number.isFinite(Number(heure))) reglages.heure = Math.max(0, Math.min(1.5, Number(heure)));
  const garder = () => {
    try {
      localStorage.setItem(MEMOIRE, JSON.stringify(reglages));
    } catch {
      // Le navigateur refuse : tant pis pour la mémoire.
    }
  };

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.append(style);
  const banc = document.createElement('section');
  banc.id = 'banc-route';
  banc.setAttribute('aria-label', 'Banc de la route');
  banc.innerHTML = `
    <h2>Banc de la route <button type="button" data-replier aria-expanded="true">Replier</button></h2>
    <div class="corps">
      <div class="puces">${INTERRUPTEURS.map((i) => `<button type="button" data-cle="${i.cle}">${i.nom}</button>`).join('')}</div>
      <div class="puces"><button type="button" data-tout>Tout</button><button type="button" data-rien>Rien</button><button type="button" data-copier>Copier mes réglages</button></div>
      <p style="margin:0">Image : <span class="ms" data-ms>…</span> par image (le jeu vise moins de 10 ms).</p>
      <label>Heure <span class="ms" data-v="heure"></span><input type="range" data-r="heure" min="-1" max="24" step="1"></label>
      ${temps ? `<div class="puces" aria-label="Le temps"><button type="button" data-temps="">Celui de la course</button>${METEOS.map((m) => `<button type="button" data-temps="${m}">${NOMS_DES_TEMPS[m]}</button>`).join('')}</div>` : ''}
      <ul>${INTERRUPTEURS.map((i) => `<li><b>${i.nom}</b> : ${i.aide}.</li>`).join('')}<li>Heure tout à gauche : celle de la course (le jour au départ, la nuit à la fin).</li></ul>
      <p style="margin:0;color:#44ccbb" data-message aria-live="polite"></p>
    </div>`;
  document.body.append(banc);

  const boutons = [...banc.querySelectorAll<HTMLButtonElement>('button[data-cle]')];
  const curseur = banc.querySelector<HTMLInputElement>('input[data-r="heure"]')!;
  const valeur = banc.querySelector<HTMLElement>('[data-v="heure"]')!;
  const texteDeLHeure = () => (reglages.heure === null ? `celle de la course (${nomDeLHeure(heureDeLaCourse())})` : nomDeLHeure(reglages.heure));
  const boutonsDuTemps = [...banc.querySelectorAll<HTMLButtonElement>('button[data-temps]')];
  const montrer = () => {
    for (const b of boutons) b.setAttribute('aria-pressed', String(reglages[b.dataset.cle as Interrupteur]));
    for (const b of boutonsDuTemps) b.setAttribute('aria-pressed', String((temps?.lire() ?? '') === b.dataset.temps));
    // Le curseur va par seizièmes d'heure : 24 crans pour 1,5.
    curseur.value = String(reglages.heure === null ? -1 : Math.round(reglages.heure * 16));
    valeur.textContent = texteDeLHeure();
  };
  for (const b of boutons)
    b.addEventListener('click', () => {
      const cle = b.dataset.cle as Interrupteur;
      reglages[cle] = !reglages[cle];
      garder();
      montrer();
    });
  for (const b of boutonsDuTemps)
    b.addEventListener('click', () => {
      temps?.imposer((b.dataset.temps || null) as Meteo | null);
      montrer();
    });
  const tous = (v: boolean) => {
    for (const { cle } of INTERRUPTEURS) reglages[cle] = v;
    garder();
    montrer();
  };
  banc.querySelector('[data-tout]')!.addEventListener('click', () => tous(true));
  banc.querySelector('[data-rien]')!.addEventListener('click', () => tous(false));
  curseur.addEventListener('input', () => {
    const v = Number(curseur.value);
    reglages.heure = v < 0 ? null : v / 16;
    garder();
    montrer();
  });
  const replier = banc.querySelector<HTMLButtonElement>('[data-replier]')!;
  replier.addEventListener('click', () => {
    const replie = banc.dataset.replie !== 'true';
    banc.dataset.replie = String(replie);
    replier.textContent = replie ? 'Ouvrir' : 'Replier';
    replier.setAttribute('aria-expanded', String(!replie));
  });
  // Copier les réglages, pour les renvoyer dans la conversation.
  banc.querySelector('[data-copier]')!.addEventListener('click', async () => {
    const oui = (v: boolean) => (v ? 'oui' : 'non');
    const impose = temps?.lire();
    const texte = `Route : soleil ${oui(reglages.soleil)}, phares ${oui(reglages.phares)}, lampes ${oui(reglages.lampes)}, brouillard ${oui(reglages.brouillard)}, météo ${oui(reglages.meteo)}, ombre ${oui(reglages.ombre)} ; heure ${texteDeLHeure()} ; temps ${impose ? NOMS_DES_TEMPS[impose] : 'celui de la course'} ; ${mesure().toFixed(1).replace('.', ',')} ms par image.`;
    const message = banc.querySelector<HTMLElement>('[data-message]')!;
    try {
      await navigator.clipboard.writeText(texte);
      message.textContent = 'Réglages copiés : collez-les dans la conversation.';
    } catch {
      message.textContent = texte;
    }
  });
  // Le temps de calcul et l'heure de la course, relus deux fois par seconde.
  const ms = banc.querySelector<HTMLElement>('[data-ms]')!;
  const minuterie = window.setInterval(() => {
    const m = mesure();
    ms.textContent = `${m.toFixed(1).replace('.', ',')} ms`;
    ms.style.color = m < 10 ? '#44ccbb' : m < 20 ? '#ffcc33' : '#ff6680';
    if (reglages.heure === null) valeur.textContent = texteDeLHeure();
  }, 500);
  montrer();
  return () => {
    window.clearInterval(minuterie);
    banc.remove();
    style.remove();
  };
}
