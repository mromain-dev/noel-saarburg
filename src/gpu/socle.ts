import socle from './socle.wgsl?raw';

/** Le shader d'un effet, avec ce que tous partagent en tête (src/gpu/socle.wgsl). */
export const avecLeSocle = (code: string): string => `${socle}\n${code}`;
