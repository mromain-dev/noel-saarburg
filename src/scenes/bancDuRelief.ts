import { valables } from './memoireDuBanc';
import { RELIEF_DU_JEU, type ReglagesDuRelief } from '../gfx/relief';

/**
 * Le banc du relief : des interrupteurs par-dessus la ville, pour juger à l'œil les quatre essais de src/gfx/relief.ts
 * (les creux, la parallaxe, la neige qui tient, les ombres du relief), dans le vrai jeu, et le temps de calcul de l'image.
 * Il ne s'ouvre qu'avec l'adresse « ?banc#ville » ; « &relief=creux,parallaxe » allume des essais dès le départ.
 * Les réglages se gardent d'une visite à l'autre (dans le navigateur).
 */

type Interrupteur = 'creux' | 'parallaxe' | 'neige' | 'ombres';
const INTERRUPTEURS: readonly { cle: Interrupteur; nom: string; aide: string }[] = [
  { cle: 'creux', nom: 'Creux', aide: 'le fond des joints et des fenêtres reçoit moins de lumière' },
  { cle: 'parallaxe', nom: 'Parallaxe', aide: 'en marchant, ce qui est en retrait glisse derrière ce qui avance' },
  { cle: 'neige', nom: 'Neige qui tient', aide: 'la neige s’entasse sur les appuis, les poutres, les corniches' },
  { cle: 'ombres', nom: 'Ombres du relief', aide: 'ce qui avance cache la lanterne et les lampes à ce qui est derrière' },
];

const MEMOIRE = 'banc-du-relief';

const STYLE = `
#banc-relief{position:fixed;left:8px;bottom:8px;z-index:10;max-width:min(360px,calc(100vw - 16px));max-height:48vh;overflow:auto;
  background:rgba(17,0,68,.92);color:#eeeeff;border:1px solid #3b2f9e;border-radius:8px;padding:10px 12px;
  font:14px/1.35 system-ui,sans-serif;display:grid;gap:8px}
#banc-relief h2{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:8px}
#banc-relief .puces{display:flex;flex-wrap:wrap;gap:6px}
#banc-relief button{font:600 14px/1 system-ui,sans-serif;min-height:40px;padding:0 10px;border-radius:6px;border:1px solid #3b2f9e;
  background:#120a4a;color:#eeeeff;cursor:pointer;touch-action:manipulation}
#banc-relief button[aria-pressed=true]{background:#ffcc33;color:#2a1700;border-color:#ffcc33}
#banc-relief button:focus-visible,#banc-relief input:focus-visible{outline:3px solid #44ccbb;outline-offset:2px}
#banc-relief label{display:grid;grid-template-columns:1fr auto;gap:0 8px}
#banc-relief input[type=range]{grid-column:1/-1;width:100%;accent-color:#ffcc33;margin:0;height:28px}
#banc-relief .ms{color:#ffcc33;font-weight:600;font-variant-numeric:tabular-nums}
#banc-relief ul{margin:0;padding-left:1.1em;color:#bdb7ec;font-size:13px}
#banc-relief[data-replie=true] .corps{display:none}
#banc-relief .corps{display:grid;gap:8px}
`;

/** Ouvre le banc ; `mesure` rend le temps moyen de calcul d'une image, en millisecondes. Rend de quoi le fermer. */
export function ouvrirLeBancDuRelief(reglages: ReglagesDuRelief, mesure: () => number, adresse: string): () => void {
  // Les réglages gardés, puis ceux de l'adresse.
  try {
    const lu = JSON.parse(localStorage.getItem(MEMOIRE) ?? 'null') as Record<string, unknown> | null;
    // Seules les valeurs du bon genre comptent : une mémoire abîmée ne casse pas le banc.
    if (lu && typeof lu === 'object') Object.assign(reglages, RELIEF_DU_JEU, valables(lu, RELIEF_DU_JEU));
  } catch {
    // Sans mémoire, le banc marche quand même.
  }
  const demande = new URLSearchParams(adresse).get('relief');
  if (demande !== null) {
    const allumes = new Set(demande.split(','));
    for (const { cle } of INTERRUPTEURS) reglages[cle] = allumes.has(cle) || allumes.has('tout');
  }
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
  banc.id = 'banc-relief';
  banc.setAttribute('aria-label', 'Banc du relief');
  banc.innerHTML = `
    <h2>Banc du relief <button type="button" data-replier aria-expanded="true">Replier</button></h2>
    <div class="corps">
      <div class="puces">${INTERRUPTEURS.map((i) => `<button type="button" data-cle="${i.cle}">${i.nom}</button>`).join('')}</div>
      <div class="puces"><button type="button" data-tout>Tout</button><button type="button" data-rien>Rien</button><button type="button" data-copier>Copier mes réglages</button></div>
      <p style="margin:0">Image : <span class="ms" data-ms>…</span> par image (le jeu vise moins de 10 ms).</p>
      <label>Profondeur du relief <span class="ms" data-v="profondeur"></span><input type="range" data-r="profondeur" min="2" max="16" step="1"></label>
      <label>Force des creux <span class="ms" data-v="forceDesCreux"></span><input type="range" data-r="forceDesCreux" min="0.1" max="1" step="0.05"></label>
      <label>Neige tombée <span class="ms" data-v="neigeTombee"></span><input type="range" data-r="neigeTombee" min="0" max="100" step="5"></label>
      <ul>${INTERRUPTEURS.map((i) => `<li><b>${i.nom}</b> : ${i.aide}.</li>`).join('')}<li>Neige tombée tout à gauche : elle s’entasse avec le temps, en deux minutes.</li></ul>
      <p style="margin:0;color:#44ccbb" data-message aria-live="polite"></p>
    </div>`;
  document.body.append(banc);

  const boutons = [...banc.querySelectorAll<HTMLButtonElement>('button[data-cle]')];
  const curseur = (cle: string) => banc.querySelector<HTMLInputElement>(`input[data-r="${cle}"]`)!;
  const valeur = (cle: string) => banc.querySelector<HTMLElement>(`[data-v="${cle}"]`)!;
  const montrer = () => {
    for (const b of boutons) b.setAttribute('aria-pressed', String(reglages[b.dataset.cle as Interrupteur]));
    curseur('profondeur').value = String(reglages.profondeur);
    valeur('profondeur').textContent = `${reglages.profondeur} px`;
    curseur('forceDesCreux').value = String(reglages.forceDesCreux);
    valeur('forceDesCreux').textContent = reglages.forceDesCreux.toFixed(2).replace('.', ',');
    curseur('neigeTombee').value = String(reglages.neigeTombee === null ? 0 : Math.round(reglages.neigeTombee * 100));
    valeur('neigeTombee').textContent = reglages.neigeTombee === null ? 'avec le temps' : `${Math.round(reglages.neigeTombee * 100)} %`;
  };
  for (const b of boutons)
    b.addEventListener('click', () => {
      const cle = b.dataset.cle as Interrupteur;
      reglages[cle] = !reglages[cle];
      garder();
      montrer();
    });
  const tous = (v: boolean) => {
    for (const { cle } of INTERRUPTEURS) reglages[cle] = v;
    garder();
    montrer();
  };
  banc.querySelector('[data-tout]')!.addEventListener('click', () => tous(true));
  banc.querySelector('[data-rien]')!.addEventListener('click', () => tous(false));
  curseur('profondeur').addEventListener('input', (e) => {
    reglages.profondeur = Number((e.target as HTMLInputElement).value);
    garder();
    montrer();
  });
  curseur('forceDesCreux').addEventListener('input', (e) => {
    reglages.forceDesCreux = Number((e.target as HTMLInputElement).value);
    garder();
    montrer();
  });
  curseur('neigeTombee').addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    reglages.neigeTombee = v === 0 ? null : v / 100;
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
    const texte = `Relief : creux ${oui(reglages.creux)}, parallaxe ${oui(reglages.parallaxe)}, neige qui tient ${oui(reglages.neige)}, ombres du relief ${oui(reglages.ombres)} ; profondeur ${reglages.profondeur} px ; force des creux ${reglages.forceDesCreux.toFixed(2).replace('.', ',')} ; neige tombée ${reglages.neigeTombee === null ? 'avec le temps' : `${Math.round(reglages.neigeTombee * 100)} %`} ; ${mesure().toFixed(1).replace('.', ',')} ms par image.`;
    const message = banc.querySelector<HTMLElement>('[data-message]')!;
    try {
      await navigator.clipboard.writeText(texte);
      message.textContent = 'Réglages copiés : collez-les dans la conversation.';
    } catch {
      message.textContent = texte;
    }
  });
  // Le temps de calcul, relu deux fois par seconde.
  const ms = banc.querySelector<HTMLElement>('[data-ms]')!;
  const minuterie = window.setInterval(() => {
    const m = mesure();
    ms.textContent = `${m.toFixed(1).replace('.', ',')} ms`;
    ms.style.color = m < 10 ? '#44ccbb' : m < 20 ? '#ffcc33' : '#ff6680';
  }, 500);
  montrer();
  return () => {
    window.clearInterval(minuterie);
    banc.remove();
    style.remove();
  };
}
