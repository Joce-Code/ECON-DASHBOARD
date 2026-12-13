/**
 * Validação de entradas vindas do navegador.
 *
 * Tudo o que chega pela rede é tratado como hostil: o ticker é limitado a
 * caracteres de símbolo da B3/Yahoo, o e-mail passa por um formato estrito e
 * o indicador/condição das regras de alerta são allowlists (nunca texto livre).
 */

export const ALERT_INDICATORS = ['IPCA', 'Selic', 'Selic Meta', 'Dólar', 'CDI'] as const;
export type AlertIndicator = (typeof ALERT_INDICATORS)[number];

export const ALERT_CONDITIONS = ['>', '<', '='] as const;
export type AlertCondition = (typeof ALERT_CONDITIONS)[number];

const TICKER_PATTERN = /^[A-Z0-9.^=-]{1,12}$/;
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

/** Normaliza e valida o ticker; devolve null quando inválido. */
export function normalizeTicker(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const ticker = raw.trim().toUpperCase();
  return TICKER_PATTERN.test(ticker) ? ticker : null;
}

export function isValidEmail(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const value = raw.trim();
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

export function isAlertIndicator(raw: unknown): raw is AlertIndicator {
  return typeof raw === 'string' && (ALERT_INDICATORS as readonly string[]).includes(raw);
}

export function isAlertCondition(raw: unknown): raw is AlertCondition {
  return typeof raw === 'string' && (ALERT_CONDITIONS as readonly string[]).includes(raw);
}

/** Limite aceito para o valor de disparo (evita números absurdos ou Infinity). */
export function parseThreshold(raw: unknown): number | null {
  // Aceita vírgula decimal (pt-BR) além do ponto.
  const normalized = typeof raw === 'string' ? raw.replace(',', '.') : raw;
  const value = typeof normalized === 'string' ? Number.parseFloat(normalized) : Number(normalized);
  if (!Number.isFinite(value) || Math.abs(value) > 1_000_000) return null;
  return value;
}

/** Escapa texto que será interpolado em HTML (e-mails de alerta). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
