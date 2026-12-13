import { FALLBACK_RATES } from '@/lib/constants';

export interface BcbRatesData {
  selicRateYearly: number; // Ex: 0.1375 (13,75% a.a.)
  ipcaRateYearly: number; // Ex: 0.0463 (4,63% a.a.)
  lastUpdated: string;
  source: 'BCB_LIVE' | 'FALLBACK';
}

/**
 * Busca a Taxa Selic Meta atual no SGS do Banco Central (Série 432).
 */
async function fetchSelicMeta(): Promise<number | null> {
  try {
    const res = await fetch(
      'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json',
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ valor: string }>;
    if (Array.isArray(data) && data.length > 0) {
      const val = parseFloat(data[0].valor);
      if (!isNaN(val) && val > 0) {
        return val / 100; // Converte % para decimal (ex: 13.75 -> 0.1375)
      }
    }
    return null;
  } catch (err) {
    console.warn('Erro ao buscar Selic do BCB:', err);
    return null;
  }
}

/**
 * Busca a expectativa de IPCA no Boletim Focus (API Olinda) para o ano corrente.
 * A API Olinda libera CORS, permitindo chamada direta do navegador.
 */
async function fetchIpcaFocus(): Promise<number | null> {
  try {
    const currentYear = new Date().getFullYear().toString();
    const url = `https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?$top=5&$filter=Indicador%20eq%20'IPCA'%20and%20DataReferencia%20eq%20'${currentYear}'&$orderby=Data%20desc&$format=json`;

    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: Array<{ Mediana: string | number }> };
    if (data?.value && data.value.length > 0) {
      const val = parseFloat(String(data.value[0].Mediana));
      if (!isNaN(val) && val > 0) {
        return val / 100; // Converte % para decimal (ex: 4.63 -> 0.0463)
      }
    }
    return null;
  } catch (err) {
    console.warn('Erro ao buscar IPCA Focus do BCB:', err);
    return null;
  }
}

/**
 * Obtém as taxas oficiais do Banco Central do Brasil com fallback em caso de falha.
 * O selo "live" só é aplicado quando ambas as séries foram lidas com sucesso.
 */
export async function getBcbLiveRates(): Promise<BcbRatesData> {
  const [selic, ipca] = await Promise.all([fetchSelicMeta(), fetchIpcaFocus()]);

  return {
    selicRateYearly: selic ?? FALLBACK_RATES.selicYearly,
    ipcaRateYearly: ipca ?? FALLBACK_RATES.ipcaYearly,
    lastUpdated: new Date().toLocaleDateString('pt-BR'),
    source: selic !== null && ipca !== null ? 'BCB_LIVE' : 'FALLBACK',
  };
}
