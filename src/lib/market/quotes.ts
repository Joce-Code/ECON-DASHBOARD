import type { AssetQuote } from '@/domain/market';

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

export function mapTickerToYahooSymbol(ticker: string): string {
  if (ticker === 'IBOV' || ticker === '^BVSP' || ticker === 'SELIC' || ticker === 'IPCA') {
    return '^BVSP';
  }
  if (ticker === 'DOLAR' || ticker === 'USDBRL') {
    return 'BRL=X';
  }
  if (ticker.endsWith('.SA') || ticker.startsWith('^') || ticker.includes('=')) {
    return ticker;
  }
  return `${ticker}.SA`;
}

function resolveUnit(ticker: string): AssetQuote['unit'] {
  return ticker === 'IBOV' || ticker === '^BVSP' ? 'PTS' : 'BRL';
}

async function fetchFromYahoo(ticker: string): Promise<AssetQuote | null> {
  try {
    const yahooSymbol = mapTickerToYahooSymbol(ticker);
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=5d`,
      {
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 60 },
      }
    );

    if (!res.ok) return null;

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            symbol?: string;
            shortName?: string;
            longName?: string;
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            regularMarketDayHigh?: number;
            regularMarketDayLow?: number;
            regularMarketVolume?: number;
          };
          indicators?: {
            quote?: Array<{ close?: Array<number | null> }>;
          };
        }>;
      };
    };

    const result = json?.chart?.result?.[0];
    const meta = result?.meta;
    const price = meta?.regularMarketPrice;
    if (!meta || typeof price !== 'number') return null;

    const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
      (v): v is number => typeof v === 'number' && Number.isFinite(v)
    );
    const prevClose = closes.length >= 2 ? closes[closes.length - 2] : meta.chartPreviousClose;
    const changePercent =
      typeof prevClose === 'number' && prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

    return {
      ticker,
      name: meta.shortName || meta.longName || ticker,
      price,
      changePercent,
      high: meta.regularMarketDayHigh ?? price,
      low: meta.regularMarketDayLow ?? price,
      volume: meta.regularMarketVolume ?? 0,
      updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      source: 'Yahoo Finance',
      isFallback: false,
      unit: resolveUnit(ticker),
    };
  } catch (err) {
    console.warn(`Yahoo Finance fetch failed for ${ticker}:`, err);
    return null;
  }
}

async function fetchFromBrapi(ticker: string): Promise<AssetQuote | null> {
  try {
    const token = process.env.BRAPI_TOKEN;
    const headers: Record<string, string> = {
      'User-Agent': BROWSER_UA,
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(
      `https://brapi.dev/api/quote/${encodeURIComponent(ticker)}?range=1d&interval=1d`,
      {
        headers,
        signal: AbortSignal.timeout(6000),
        next: { revalidate: 60 },
      }
    );

    if (!res.ok) return null;

    const data = (await res.json()) as {
      results?: Array<{
        symbol?: string;
        shortName?: string;
        longName?: string;
        regularMarketPrice?: number;
        regularMarketChangePercent?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketVolume?: number;
      }>;
    };

    const result = data?.results?.[0];
    if (!result || typeof result.regularMarketPrice !== 'number') return null;

    return {
      ticker: result.symbol || ticker,
      name: result.shortName || result.longName || ticker,
      price: result.regularMarketPrice,
      changePercent: result.regularMarketChangePercent ?? 0,
      high: result.regularMarketDayHigh ?? result.regularMarketPrice,
      low: result.regularMarketDayLow ?? result.regularMarketPrice,
      volume: result.regularMarketVolume ?? 0,
      updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      source: 'Brapi',
      isFallback: false,
      unit: resolveUnit(ticker),
    };
  } catch (err) {
    console.warn(`Brapi fetch failed for ${ticker}:`, err);
    return null;
  }
}

export function generateFallbackQuote(ticker: string): AssetQuote {
  const basePrices: Record<string, { price: number; name: string }> = {
    BOVA11: { price: 162.73, name: 'iShares Ibovespa Fundo de Índice' },
    PETR4: { price: 41.38, name: 'Petróleo Brasileiro S.A. - Petrobras' },
    VALE3: { price: 56.93, name: 'Vale S.A.' },
    BBAS3: { price: 15.39, name: 'Banco do Brasil S.A.' },
    CMIG4: { price: 10.86, name: 'Cia Energética de Minas Gerais - CEMIG' },
    IVVB11: { price: 461.3, name: 'iShares S&P 500 Fundo de Índice' },
    MXRF11: { price: 8.51, name: 'Maxi Renda Fundo Imobiliário' },
    ITUB4: { price: 38.48, name: 'Itaú Unibanco Holding S.A.' },
  };

  const asset = basePrices[ticker] || { price: 100.0, name: `${ticker} - Ativo B3` };
  return {
    ticker,
    name: asset.name,
    price: asset.price,
    changePercent: 0,
    high: Math.round(asset.price * 1.012 * 100) / 100,
    low: Math.round(asset.price * 0.988 * 100) / 100,
    volume: 0,
    updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    source: 'Fallback',
    isFallback: true,
    unit: resolveUnit(ticker),
  };
}

export async function fetchAssetQuote(ticker: string): Promise<AssetQuote> {
  if (process.env.BRAPI_TOKEN) {
    const brapiQuote = await fetchFromBrapi(ticker);
    if (brapiQuote) return brapiQuote;
  }

  const yahooQuote = await fetchFromYahoo(ticker);
  if (yahooQuote) return yahooQuote;

  const freeBrapiQuote = await fetchFromBrapi(ticker);
  if (freeBrapiQuote) return freeBrapiQuote;

  return generateFallbackQuote(ticker);
}
