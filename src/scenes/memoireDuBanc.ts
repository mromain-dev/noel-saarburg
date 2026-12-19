/**
 * Ce qui, dans des réglages relus de la mémoire du navigateur, a le même genre que les réglages du jeu
 * (un nombre fini pour un nombre, un oui-non pour un oui-non). Le reste est oublié : une mémoire abîmée ne casse pas un banc.
 */
export function valables<T extends object>(lu: Record<string, unknown>, modele: T): Partial<T> {
  const bons: Record<string, unknown> = {};
  for (const [cle, defaut] of Object.entries(modele)) {
    const v = lu[cle];
    if (typeof v !== typeof defaut) continue;
    if (typeof v === 'number' && !Number.isFinite(v)) continue;
    bons[cle] = v;
  }
  return bons as Partial<T>;
}
