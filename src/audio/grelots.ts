import { generateur } from '../core/hasard';

/**
 * Le son des grelots d'un attelage, calculé (docs/titre.md, « Les grelots ») : une secousse de la lanière de cuir,
 * huit petites cloches, et dans chacune une bille qui tape deux ou trois fois. Sans navigateur, testé.
 *
 * Chaque cloche est faite de quatre résonances (des sons purs qui s'éteignent d'eux-mêmes), que chaque coup de bille réveille :
 * les aigus partent les premiers, le corps reste un peu plus longtemps. Le tout en 8 bits, comme un échantillon de l'Amiga.
 */
export const FREQUENCE_DES_GRELOTS = 32000;
export const DUREE_DES_GRELOTS = 0.5;
/** Les secousses toutes faites : quatre, jouées tour à tour, pour que deux de suite ne soient jamais les mêmes. */
export const SECOUSSES = 4;
/** Leur volume tout près, à comparer aux 0,9 de la musique. */
export const VOLUME_DES_GRELOTS = 0.42;
/** Au loin, l'air mange les aigus : la fréquence où le son se coupe, en hertz. `clarte` : 1 tout près, 0 très loin. */
export const coupureDesGrelots = (clarte: number) => 6000 + 8000 * clarte;

const CLOCHES = 8;
/** Les résonances d'un grelot : sa hauteur par rapport au corps, sa force, le temps qu'elle met à s'éteindre (secondes). */
const RESONANCES = [
  [1, 0.3, 0.17],
  [1.51, 1, 0.14],
  [2.07, 0.8, 0.1],
  [2.6, 0.45, 0.06],
] as const;

/** Une secousse, entre -1 et 1. */
export function secousse(numero: number): Float32Array<ArrayBuffer> {
  const hasard = generateur(0x6e0e1 + numero * 7919);
  const sr = FREQUENCE_DES_GRELOTS;
  const n = Math.round(DUREE_DES_GRELOTS * sr);
  const son = new Float32Array(n);
  for (let c = 0; c < CLOCHES; c++) {
    // Du plus gros grelot au plus petit, chacun un peu faux : c'est ce qui les fait briller ensemble.
    // Haut perchés, entre 5 et 10 kHz : au-dessus de la musique, et sans la dureté des 2 à 4 kHz.
    const corps = 3300 * 1.06 ** c * (0.985 + 0.03 * hasard());
    // La bille tape quand la lanière tombe, puis quand elle remonte ; une cloche sur deux, elle rebondit encore.
    const coups = [0.012 * hasard(), 0.05 + 0.035 * hasard(), 0.1 + 0.05 * hasard()].map((t, k) => ({ i: Math.round(t * sr), force: [1, 0.45, c % 2 ? 0.2 : 0][k] * (0.6 + 0.4 * hasard()) }));
    for (const [rapport, force, duree] of RESONANCES) {
      const f = corps * rapport;
      if (f > sr * 0.45) continue;
      const r = Math.exp(-3 / (duree * sr));
      const [a, b, gain] = [2 * r * Math.cos((2 * Math.PI * f) / sr), -r * r, force * Math.sin((2 * Math.PI * f) / sr)];
      let [y1, y2] = [0, 0];
      for (let i = 0, k = 0; i < n; i++) {
        let y = a * y1 + b * y2;
        while (k < coups.length && coups[k].i === i) y += gain * coups[k++].force;
        y2 = y1;
        y1 = y;
        son[i] += y;
      }
    }
  }
  // Ramené à la même crête, éteint tout à fait à la fin, puis en 8 bits.
  const crete = son.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (let i = 0; i < n; i++) son[i] = Math.round((son[i] / crete) * Math.min(1, (n - i) / (0.1 * n)) * 120) / 127;
  return son;
}
