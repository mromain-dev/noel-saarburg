/**
 * Le hasard du jeu : un générateur à graine (xorshift 32 bits).
 * La même graine rend toujours la même suite : une partie se rejoue et se teste.
 * Jamais `Math.random` dans la logique.
 */
export function generateur(graine: number): () => number {
  let s = graine >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
