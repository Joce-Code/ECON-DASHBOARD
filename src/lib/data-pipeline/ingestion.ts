// Bronze Layer: Ingestão bruta com suporte a Edge Cache / ISR e retentativas para instabilidades do BCB
const BASE_ODATA = "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata";
const BASE_SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs";

async function fetchJsonWithRetry(url: string, label: string, attempts = 3): Promise<unknown> {
  let lastError: unknown;

  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        next: { revalidate: 3600 },
        headers: {
          Accept: "application/json",
          "User-Agent": "FocusTracker/1.0",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} em ${label}`);
      }

      const text = await res.text();
      if (text.trimStart().startsWith("<")) {
        throw new Error(`Resposta HTML inesperada em ${label}`);
      }

      return JSON.parse(text);
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1)));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Falha na ingestão Bronze: ${label}`);
}

export async function fetchBronzeFocusMensal() {
  const filter = encodeURIComponent("Indicador eq 'IPCA'");
  const url = `${BASE_ODATA}/ExpectativaMercadoMensais?$filter=${filter}&$orderby=Data%20desc&$top=100&$format=json`;
  return fetchJsonWithRetry(url, "Focus Mensal");
}

export async function fetchBronzeFocusCopom() {
  const filter = encodeURIComponent("Indicador eq 'Selic'");
  const url = `${BASE_ODATA}/ExpectativasMercadoSelic?$filter=${filter}&$orderby=Data%20desc&$top=50&$format=json`;
  return fetchJsonWithRetry(url, "Focus Copom");
}

export async function fetchBronzeSGS(code: number) {
  // Para SGS, o BCB impõe um limite máximo de 20 registros nesse endpoint
  const url = `${BASE_SGS}.${code}/dados/ultimos/20?formato=json`;
  return fetchJsonWithRetry(url, `SGS ${code}`);
}
