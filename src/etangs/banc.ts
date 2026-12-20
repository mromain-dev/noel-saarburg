import { GLISSE, type ReglagesDeLaGlisse } from './glisse';

/**
 * Le banc de la glisse : des curseurs par-dessus l'étang, pour régler la sensation à la main, dans le vrai jeu,
 * avec le temps de calcul de l'image. Il ne s'ouvre qu'avec l'adresse « ?banc#etangs ».
 * Les réglages se gardent d'une visite à l'autre (dans le navigateur) ; « Copier » les donne en texte, à renvoyer.
 */

interface Curseur {
  cle: keyof ReglagesDeLaGlisse;
  nom: string;
  aide: string;
  min: number;
  max: number;
  pas: number;
}

/** Les trois premiers sont les plus utiles. */
export const CURSEURS: readonly Curseur[] = [
  { cle: 'elan', nom: 'Élan', aide: 'la force de la poussée : plus haut, on part plus vite', min: 2, max: 12, pas: 0.1 },
  { cle: 'garde', nom: 'Glisse', aide: 'la vitesse gardée après une seconde sans rien toucher (doit rester à 0,90 au moins)', min: 0.9, max: 0.995, pas: 0.005 },
  { cle: 'virage', nom: 'Virage', aide: 'la force du virage : plus haut, les courbes sont plus serrées', min: 2, max: 16, pas: 0.25 },
  { cle: 'vitesseMax', nom: 'Vitesse', aide: 'la vitesse où pousser n’accélère plus, en cases par seconde', min: 2, max: 8, pas: 0.1 },
  { cle: 'pente', nom: 'Pente', aide: 'l’élan que donne une pente qui descend', min: 1, max: 9, pas: 0.25 },
  { cle: 'virageMax', nom: 'Virage lent', aide: 'le virage le plus serré, en tours par seconde, quand on va doucement', min: 0.2, max: 2, pas: 0.05 },
  { cle: 'retenue', nom: 'Retenue', aide: 'pousser à l’envers retient un peu (0 : pas du tout)', min: 0, max: 1, pas: 0.05 },
  { cle: 'vitesseNeige', nom: 'Neige', aide: 'la vitesse de la marche dans la neige', min: 0.6, max: 3, pas: 0.1 },
  { cle: 'rebond', nom: 'Rebond', aide: 'ce que rend un mur de glace ou de bois (0 : rien)', min: 0, max: 0.9, pas: 0.05 },
  { cle: 'pirouette', nom: 'Pirouette', aide: 'la durée de la pirouette, en secondes', min: 0.2, max: 1.2, pas: 0.05 },
];

const MEMOIRE = 'banc-des-etangs';

const STYLE = `
#banc-etangs{position:fixed;left:8px;bottom:8px;z-index:10;max-width:min(360px,calc(100vw - 16px));max-height:56vh;overflow:auto;
  background:rgba(15,36,80,.93);color:#eeeeff;border:1px solid #3a6eac;border-radius:8px;padding:10px 12px;
  font:14px/1.35 system-ui,sans-serif;display:grid;gap:8px}
#banc-etangs h2{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:8px}
#banc-etangs .puces{display:flex;flex-wrap:wrap;gap:6px}
#banc-etangs button{font:600 14px/1 system-ui,sans-serif;min-height:40px;padding:0 10px;border-radius:6px;border:1px solid #3a6eac;
  background:#173266;color:#eeeeff;cursor:pointer;touch-action:manipulation}
#banc-etangs button:focus-visible,#banc-etangs input:focus-visible{outline:3px solid #f5c451;outline-offset:2px}
#banc-etangs label{display:grid;grid-template-columns:1fr auto;gap:0 8px}
#banc-etangs label small{grid-column:1/-1;color:#bcc6ec;font-size:12px}
#banc-etangs input[type=range]{grid-column:1/-1;width:100%;accent-color:#f5c451;margin:0;height:28px}
#banc-etangs .ms{color:#f5c451;font-weight:600;font-variant-numeric:tabular-nums}
#banc-etangs[data-replie=true] .corps{display:none}
#banc-etangs .corps{display:grid;gap:8px}
`;

const enTexte = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, '').replace('.', ','));

/**
 * Ouvre le banc sur ces réglages (ils changent en direct) ; `mesure` rend le temps moyen de calcul d'une image,
 * en millisecondes ; `vitesse` celle de l'enfant ; `recommencer` remet l'enfant au départ. Rend de quoi le fermer.
 */
export function ouvrirLeBancDesEtangs(reglages: ReglagesDeLaGlisse, mesure: () => number, vitesse: () => number, recommencer: () => void): () => void {
  try {
    const lu = JSON.parse(localStorage.getItem(MEMOIRE) ?? 'null') as Partial<ReglagesDeLaGlisse> | null;
    if (lu) for (const { cle } of CURSEURS) if (typeof lu[cle] === 'number' && Number.isFinite(lu[cle])) reglages[cle] = lu[cle];
  } catch {
    // Sans mémoire, le banc marche quand même.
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
  banc.id = 'banc-etangs';
  banc.setAttribute('aria-label', 'Banc de la glisse');
  banc.innerHTML = `
    <h2>Banc de la glisse <button type="button" data-replier aria-expanded="true">Replier</button></h2>
    <div class="corps">
      <p style="margin:0">Image : <span class="ms" data-ms>…</span> (moins de 6 ms) · vitesse <span class="ms" data-vitesse>…</span></p>
      ${CURSEURS.map((c) => `<label>${c.nom} <span class="ms" data-v="${c.cle}"></span><small>${c.aide}</small><input type="range" data-r="${c.cle}" min="${c.min}" max="${c.max}" step="${c.pas}"></label>`).join('')}
      <div class="puces"><button type="button" data-copier>Copier mes réglages</button><button type="button" data-jeu>Ceux du jeu</button><button type="button" data-depart>Recommencer</button></div>
      <p style="margin:0;color:#f5c451" data-message aria-live="polite"></p>
    </div>`;
  document.body.append(banc);

  const montrer = () => {
    for (const c of CURSEURS) {
      banc.querySelector<HTMLInputElement>(`input[data-r="${c.cle}"]`)!.value = String(reglages[c.cle]);
      banc.querySelector<HTMLElement>(`[data-v="${c.cle}"]`)!.textContent = enTexte(reglages[c.cle]);
    }
  };
  for (const c of CURSEURS) {
    const entree = banc.querySelector<HTMLInputElement>(`input[data-r="${c.cle}"]`)!;
    entree.addEventListener('input', () => {
      reglages[c.cle] = Number(entree.value);
      garder();
      montrer();
    });
  }
  banc.querySelector('[data-jeu]')!.addEventListener('click', () => {
    Object.assign(reglages, GLISSE);
    garder();
    montrer();
  });
  banc.querySelector('[data-depart]')!.addEventListener('click', () => recommencer());
  const replier = banc.querySelector<HTMLButtonElement>('[data-replier]')!;
  replier.addEventListener('click', () => {
    const replie = banc.dataset.replie !== 'true';
    banc.dataset.replie = String(replie);
    replier.textContent = replie ? 'Ouvrir' : 'Replier';
    replier.setAttribute('aria-expanded', String(!replie));
  });
  banc.querySelector('[data-copier]')!.addEventListener('click', async () => {
    const texte = `Étangs, glisse : ${CURSEURS.map((c) => `${c.nom.toLowerCase()} ${enTexte(reglages[c.cle])}`).join(', ')} ; ${mesure().toFixed(1).replace('.', ',')} ms par image.`;
    const message = banc.querySelector<HTMLElement>('[data-message]')!;
    try {
      await navigator.clipboard.writeText(texte);
      message.textContent = 'Réglages copiés : collez-les dans la conversation.';
    } catch {
      message.textContent = texte;
    }
  });
  // Les touches du clavier jouent l'étang, pas le curseur qui a la main.
  banc.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && (e.code.startsWith('Arrow') || e.code === 'Space')) {
      e.preventDefault();
      e.target.blur();
    }
  });
  const ms = banc.querySelector<HTMLElement>('[data-ms]')!;
  const vit = banc.querySelector<HTMLElement>('[data-vitesse]')!;
  const minuterie = window.setInterval(() => {
    const m = mesure();
    ms.textContent = `${m.toFixed(2).replace('.', ',')} ms`;
    ms.style.color = m < 6 ? '#6abd44' : m < 10 ? '#f5c451' : '#ff6680';
    vit.textContent = `${Math.round(vitesse())} px/s`;
  }, 250);
  montrer();
  return () => {
    window.clearInterval(minuterie);
    banc.remove();
    style.remove();
  };
}
