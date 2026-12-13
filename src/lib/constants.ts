/**
 * Valores de referência usados quando as APIs oficiais (SGS/Focus/PTAX)
 * estão indisponíveis. Mantidos em um único lugar para evitar divergência
 * entre painel, simulador e APIs internas.
 */
export const FALLBACK_MACRO = {
  selicMeta: 13.75,
  selicOver: 13.65,
  ipca12m: 4.63,
  dolar: 5.73,
} as const;

/** Mesmos valores de FALLBACK_MACRO, porém em decimal (ex.: 0.1375). */
export const FALLBACK_RATES = {
  selicYearly: FALLBACK_MACRO.selicMeta / 100,
  ipcaYearly: FALLBACK_MACRO.ipca12m / 100,
  dolar: FALLBACK_MACRO.dolar,
} as const;

export const DEFAULT_USER_AGENT = 'FocusTracker/1.0';
