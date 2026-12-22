import { describe, expect, it } from 'vitest';
import { garderLEcranAllume } from '../src/core/ecranAllume';

/** Une fausse page et un faux navigateur : ce qu'on lui demande, et de quoi reprendre le verrou. */
function essai(refus = 0) {
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
  const vu = { demandes: 0 };
  let verrou = new EventTarget();
  const veilleur = {
    request: async () => {
      if (++vu.demandes <= refus) throw new Error('refusé');
      return (verrou = new EventTarget());
    },
  };
  garderLEcranAllume(veilleur as never, page as never);
  const attendre = () => new Promise((r) => setTimeout(r));
  return { page, vu, attendre, reprendre: () => verrou.dispatchEvent(new Event('release')) };
}

describe('l’écran allumé', () => {
  it('se demande au départ, une seule fois tant qu’il est tenu', async () => {
    const e = essai();
    await e.attendre();
    e.page.dispatchEvent(new Event('pointerup'));
    e.page.dispatchEvent(new Event('keydown'));
    await e.attendre();
    expect(e.vu.demandes).toBe(1);
  });

  it('se redemande au retour sur la page, pas quand elle se cache', async () => {
    const e = essai();
    await e.attendre();
    e.reprendre();
    e.page.visibilityState = 'hidden';
    e.page.dispatchEvent(new Event('visibilitychange'));
    await e.attendre();
    expect(e.vu.demandes).toBe(1);
    e.page.visibilityState = 'visible';
    e.page.dispatchEvent(new Event('visibilitychange'));
    await e.attendre();
    expect(e.vu.demandes).toBe(2);
  });

  it('se redemande au geste suivant après un refus, et se passe d’un navigateur qui ne sait pas', async () => {
    const e = essai(1);
    await e.attendre();
    e.page.dispatchEvent(new Event('pointerup'));
    await e.attendre();
    expect(e.vu.demandes).toBe(2);
    expect(() => garderLEcranAllume(undefined, e.page as never)).not.toThrow();
  });
});
