import { NextResponse } from 'next/server';
import type { MacroRatesContext } from '@/domain/market';
import { FALLBACK_MACRO } from '@/lib/constants';
import { getGoldKPIs } from '@/lib/data-pipeline/aggregators';
import { generateQuantitativeAnalysis } from '@/lib/market/analysis';
import { fetchRealGoogleNews } from '@/lib/market/news';
import { fetchAssetQuote, generateFallbackQuote } from '@/lib/market/quotes';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let cleanTicker = 'BOVA11';
  try {
    const body = (await req.json().catch(() => ({}))) as { ticker?: string };
    cleanTicker = (body.ticker || 'BOVA11').trim().toUpperCase();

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
