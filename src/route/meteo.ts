/**
 * La météo de la route : les temps qu'il peut faire. Le tirage, les suites et les effets viennent à l'étape 4 (PLAN_ROUTE.md).
 */

export type Meteo = 'eclaircie' | 'neige' | 'grosse-neige' | 'brouillard' | 'verglas' | 'vent';

export const METEOS: readonly Meteo[] = ['eclaircie', 'neige', 'grosse-neige', 'brouillard', 'verglas', 'vent'];
