/**
 * Le hasard du jeu : un générateur à graine (xorshift 32 bits).
 * La même graine rend toujours la même suite : une partie se rejoue et se teste.
 * Jamais `Math.random` dans la logique.
 */
export function generateur(graine: number): () => number {
  let s = graine >>> 0 || 1;
  return () => {
    s = pasDuHasard(s);
    return (s >>> 0) / 4294967296;
  };
}

/**
 * Un pas du générateur, pour un état qui garde son hasard dans un nombre (et se compare, se copie, se rejoue) :
 * `etat.hasard = pasDuHasard(etat.hasard)`, puis `etat.hasard / 4294967296` donne un nombre de 0 à 1.
 */
export function pasDuHasard(s: number): number {
  s = s >>> 0 || 1;
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  return s >>> 0;
}

/**
 * Mêle des nombres en une graine de 32 bits (le mélange final de MurmurHash3).
 * Pour tirer d'une seule graine plusieurs suites qui ne se mêlent pas : `melange(graine, etape, usage)`.
 */
export function melange(...nombres: number[]): number {
  let h = 0x9e3779b9;
  for (const n of nombres) {
    // Les nombres jusqu'à 2^53 : la partie haute compte aussi.
    const bas = n >>> 0;
    const haut = Math.floor(n / 4294967296) >>> 0;
    for (const k of [bas, haut]) {
      h ^= Math.imul(k ^ (k >>> 16), 0x85ebca6b);
      h = Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64;
    }
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0 || 1;
}
