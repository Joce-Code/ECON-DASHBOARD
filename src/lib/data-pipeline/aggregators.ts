import { fetchBronzeFocusMensal, fetchBronzeFocusCopom, fetchBronzeSGS } from "./ingestion";
import { FocusResponseSchema, SGSResponseSchema } from "./observability";

export interface FocusDataItem {
  Data: string;
  DataReferencia?: string;
  Reuniao?: string;
  Mediana: number;
  Indicador: string;
  baseCalculo?: number;
}

export interface FocusMensalResult {
  ipca: FocusDataItem[];
  error?: boolean;
}

export interface FocusCopomResult {
  reuniões: FocusDataItem[];
  error?: boolean;
}

export interface KpiMetric {
  valor: number;
  delta?: string;
  data: string;
  anual?: number;
}

export interface GoldKPIsData {
  ipca?: KpiMetric;
  ipcaMeta?: { valor: number; tolMin: number; tolMax: number };
  selic?: KpiMetric;
  selicMeta?: KpiMetric;
  dolar?: KpiMetric;
  cdi?: KpiMetric;
  error?: boolean;
  partialError?: boolean;
}

function parseBcbDate(dateStr: string): number {
  const parts = dateStr.split("/");
  if (parts.length !== 3) return 0;
  const [dd, mm, yyyy] = parts;
  return Number(`${yyyy}${mm.padStart(2, "0")}${dd.padStart(2, "0")}`);
}

async function fetchSortedSGS(code: number) {
  const raw = await fetchBronzeSGS(code);
  const parsed = SGSResponseSchema.parse(raw);
  return [...parsed].sort((a, b) => parseBcbDate(a.data) - parseBcbDate(b.data));
}

function toMetric(series: { data: string; valor: number }[], decimals = 2): KpiMetric | undefined {
  if (!series || series.length === 0) return undefined;
  const curr = series[series.length - 1];
  const prev = series.length >= 2 ? series[series.length - 2] : curr;
  return {
    valor: curr.valor,
    delta: (curr.valor - prev.valor).toFixed(decimals),
    data: curr.data,
  };
}

// Gold Layer: Limpeza, Validação Zod e Agregação de Deltas

export async function getGoldFocusMensal(): Promise<FocusMensalResult> {
  try {
    const raw = await fetchBronzeFocusMensal();
    const parsed = FocusResponseSchema.parse(raw);

    const latestDate = parsed.value.length > 0 ? parsed.value[0].Data : "";

    let ipca = parsed.value.filter(
      (v) => v.Indicador === "IPCA" && v.baseCalculo === 0 && v.Data === latestDate
    );

    ipca.sort((a, b) => {
      const [mA, yA] = (a.DataReferencia || "").split("/");
      const [mB, yB] = (b.DataReferencia || "").split("/");
      return Number(yA) * 12 + Number(mA) - (Number(yB) * 12 + Number(mB));
    });

    ipca = ipca.slice(0, 4);

    return { ipca };
  } catch (e) {
    console.error("Data Observability Error [Focus Mensal]:", e);
    return { ipca: [], error: true };
  }
}

export async function getGoldFocusCopom(): Promise<FocusCopomResult> {
  try {
    const raw = await fetchBronzeFocusCopom();
    const parsed = FocusResponseSchema.parse(raw);

    const latestDate = parsed.value.length > 0 ? parsed.value[0].Data : "";

    let reunions = parsed.value.filter(
      (v) => v.Reuniao && v.Reuniao.startsWith("R") && v.baseCalculo === 0 && v.Data === latestDate
    );

    reunions.sort((a, b) => {
      const matchA = a.Reuniao?.match(/R(\d+)\/(\d+)/);
      const matchB = b.Reuniao?.match(/R(\d+)\/(\d+)/);
      if (!matchA || !matchB) return 0;
      return Number(matchA[2]) * 100 + Number(matchA[1]) - (Number(matchB[2]) * 100 + Number(matchB[1]));
    });

    reunions = reunions.slice(0, 4);

    return { reuniões: reunions };
  } catch (e) {
    console.error("Data Observability Error [Focus Copom]:", e);
    return { reuniões: [], error: true };
  }
}

export async function getGoldKPIs(): Promise<GoldKPIsData> {
  try {
    // 13522 = IPCA Acumulado 12 meses
    // 4189  = Selic acumulada no mês anualizada (Over)
    // 432   = Taxa Selic Meta (Copom)
    // 10813 = Dólar PTAX Venda (fallback série 1)
    // 4391  = CDI acumulado no mês | 4389 = CDI anualizado (base 252)
    const [resIpca, resSelicOver, resSelicMeta, resDolar, resCdiMes, resCdiAnual] =
      await Promise.allSettled([
        fetchSortedSGS(13522),
        fetchSortedSGS(4189),
        fetchSortedSGS(432),
        fetchSortedSGS(10813).catch(() => fetchSortedSGS(1)),
        fetchSortedSGS(4391),
        fetchSortedSGS(4389),
      ]);

    const ipca = resIpca.status === "fulfilled" ? toMetric(resIpca.value, 2) : undefined;
    const selic = resSelicOver.status === "fulfilled" ? toMetric(resSelicOver.value, 2) : undefined;
    const selicMeta = resSelicMeta.status === "fulfilled" ? toMetric(resSelicMeta.value, 2) : undefined;
    const dolar = resDolar.status === "fulfilled" ? toMetric(resDolar.value, 4) : undefined;

    let cdi: KpiMetric | undefined;
    if (resCdiMes.status === "fulfilled") {
      cdi = toMetric(resCdiMes.value, 2);
      if (cdi && resCdiAnual.status === "fulfilled" && resCdiAnual.value.length > 0) {
        cdi.anual = resCdiAnual.value[resCdiAnual.value.length - 1].valor;
      }
    }

    const coreCount = [ipca, selic, selicMeta, dolar].filter(Boolean).length;
    if (coreCount === 0) {
      return { error: true };
    }

    return {
      ipca,
      ipcaMeta: { valor: 3.0, tolMin: 1.5, tolMax: 4.5 },
      selic,
      selicMeta,
      dolar,
      cdi,
      partialError: coreCount < 4,
    };
  } catch (e) {
    console.error("Data Observability Error [SGS KPIs]:", e);
    return { error: true };
  }
}
