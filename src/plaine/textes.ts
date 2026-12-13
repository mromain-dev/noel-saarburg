/**
 * Les textes de la plaine. Aucune ligne pendant l'épreuve (docs/plaine.md, « Le geste et le sourire »).
 * Seul l'écran de la défaite dit ce qui est arrivé, sans reproche, et ce que le joueur peut faire : l'aider à se rendormir.
 * Choisi par Mathieu le 13 décembre 2026.
 */
export const RECIT_DE_LA_DEFAITE: readonly string[] = ["OH NON, L'ENFANT EST RÉVEILLÉ.", 'AIDE-LE À SE RENDORMIR.'];

/**
 * L'image derrière la ligne (assets/plaine/reveil.png) : l'enfant assis dans son lit, la pleine lune, le chat en peluche qui veille.
 * Les deux lignes se posent sur le mur, entre le cadre et la tête de l'enfant.
 */
export const IMAGE_DE_LA_DEFAITE = { cle: 'plaine-reveil', poses: ['plaine-reveil-chat-2', 'plaine-reveil-chat-3'], hautDuRecit: 70 } as const;
