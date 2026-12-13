import { NextResponse } from 'next/server';
import type { MacroRatesContext } from '@/domain/market';
import { FALLBACK_MACRO } from '@/lib/constants';
import { getGoldKPIs } from '@/lib/data-pipeline/aggregators';
import { generateQuantitativeAnalysis } from '@/lib/market/analysis';
import { fetchRealGoogleNews } from '@/lib/market/news';
import { fetchAssetQuote, generateFallbackQuote } from '@/lib/market/quotes';
import { clientIpFrom, rateLimit } from '@/lib/security/rate-limit';
import { normalizeTicker } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

/** 30 buscas por minuto por IP: suficiente para uso normal, barra raspagem. */
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

export async function POST(req: Request) {
  const limit = rateLimit(`asset-news:${clientIpFrom(req)}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.ok) {
    const retryAfter = Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: 'Muitas requisições. Tente novamente em instantes.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  let rawTicker: unknown = 'BOVA11';
  try {
    const body = (await req.json().catch(() => ({}))) as { ticker?: unknown };
    rawTicker = body.ticker ?? 'BOVA11';
  } catch {
    rawTicker = 'BOVA11';
  }

  const cleanTicker = normalizeTicker(rawTicker);
  if (!cleanTicker) {
    return NextResponse.json(
      { error: 'Código de ativo inválido. Use até 12 caracteres, como PETR4 ou BOVA11.' },
      { status: 400 }
    );
  }

  try {
    const [quoteData, realNews, kpis] = await Promise.all([
      fetchAssetQuote(cleanTicker),
      fetchRealGoogleNews(cleanTicker),
      getGoldKPIs().catch(() => ({ error: true as const })),
    ]);

    const macro: MacroRatesContext = {
      selicMeta:
        !kpis.error && kpis.selicMeta ? kpis.selicMeta.valor : FALLBACK_MACRO.selicMeta,
      ipca12m: !kpis.error && kpis.ipca ? kpis.ipca.valor : FALLBACK_MACRO.ipca12m,
      dolar: !kpis.error && kpis.dolar ? kpis.dolar.valor : undefined,
    };

    const quantitativeAnalysis = generateQuantitativeAnalysis(
      cleanTicker,
      quoteData,
      realNews,
      macro
    );

    return NextResponse.json({
      quote: quoteData,
      analysis: quantitativeAnalysis,
      macro,
    });
  } catch (error: unknown) {
    console.error('Error in asset-news API:', error);
    const fallbackQuote = generateFallbackQuote(cleanTicker);
    const fallbackMacro: MacroRatesContext = {
      selicMeta: FALLBACK_MACRO.selicMeta,
      ipca12m: FALLBACK_MACRO.ipca12m,
    };
    const fallbackAnalysis = generateQuantitativeAnalysis(
      cleanTicker,
      fallbackQuote,
      [],
      fallbackMacro
    );
    return NextResponse.json({
      quote: fallbackQuote,
      analysis: fallbackAnalysis,
      macro: fallbackMacro,
    });
  }
}
