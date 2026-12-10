import { NextResponse } from 'next/server';
import { getGoldKPIs } from '@/lib/data-pipeline/aggregators';

export const dynamic = 'force-dynamic';

interface AssetQuoteData {
  ticker: string;
  name: string;
  price: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  updatedAt: string;
  source: 'Yahoo Finance' | 'Brapi' | 'Fallback';
  isFallback: boolean;
  unit: 'BRL' | 'PTS';
}

interface RealNewsItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  impact: 'POSITIVO' | 'NEGATIVO' | 'NEUTRO';
  impactDetail: string;
  category: string;
  source: string;
  pubDate: string;
}

interface MacroRatesContext {
  selicMeta: number;
  ipca12m: number;
  dolar?: number;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function mapTickerToYahooSymbol(ticker: string): string {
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
      selicMeta: !kpis.error && kpis.selicMeta ? kpis.selicMeta.valor : 13.75,
      ipca12m: !kpis.error && kpis.ipca ? kpis.ipca.valor : 4.63,
      dolar: !kpis.error && kpis.dolar ? kpis.dolar.valor : undefined,
    };

    const quantitativeAnalysis = generateQuantitativeAnalysis(cleanTicker, quoteData, realNews, macro);

    return NextResponse.json({
      quote: quoteData,
      analysis: quantitativeAnalysis,
      macro,
    });
  } catch (error: unknown) {
    console.error('Error in asset-news API:', error);
    const fallbackQuote = generateFallbackQuote(cleanTicker);
    const fallbackMacro: MacroRatesContext = { selicMeta: 13.75, ipca12m: 4.63 };
    const fallbackAnalysis = generateQuantitativeAnalysis(cleanTicker, fallbackQuote, [], fallbackMacro);
    return NextResponse.json({
      quote: fallbackQuote,
      analysis: fallbackAnalysis,
      macro: fallbackMacro,
    });
  }
}

async function fetchFromYahoo(ticker: string): Promise<AssetQuoteData | null> {
  try {
    const yahooSymbol = mapTickerToYahooSymbol(ticker);
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=5d`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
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
      typeof prevClose === 'number' && prevClose > 0
        ? ((price - prevClose) / prevClose) * 100
        : 0;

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
      unit: ticker === 'IBOV' || ticker === '^BVSP' ? 'PTS' : 'BRL',
    };
  } catch (err) {
    console.warn(`Yahoo Finance fetch failed for ${ticker}:`, err);
    return null;
  }
}

async function fetchFromBrapi(ticker: string): Promise<AssetQuoteData | null> {
  try {
    const token = process.env.BRAPI_TOKEN;
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`https://brapi.dev/api/quote/${encodeURIComponent(ticker)}?range=1d&interval=1d`, {
      headers,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 60 },
    });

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
      unit: ticker === 'IBOV' || ticker === '^BVSP' ? 'PTS' : 'BRL',
    };
  } catch (err) {
    console.warn(`Brapi fetch failed for ${ticker}:`, err);
    return null;
  }
}

async function fetchAssetQuote(ticker: string): Promise<AssetQuoteData> {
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

function classifyHeadlineCategory(title: string): 'Fiscal' | 'Juros/Selic' | 'Ações/FIIs' {
  const lower = title.toLowerCase();
  if (/(fiscal|governo|arcabouço|tributo|imposto|orçamento|fazenda|haddad|dívida|gasto|superávit|déficit)/.test(lower)) {
    return 'Fiscal';
  }
  if (/(selic|copom|juros|ipca|inflação|bc\b|banco central|galípolo|câmbio|dólar|ptax|cdi|tesouro)/.test(lower)) {
    return 'Juros/Selic';
  }
  return 'Ações/FIIs';
}

function classifyHeadlineImpact(title: string): 'POSITIVO' | 'NEGATIVO' | 'NEUTRO' {
  const lower = title.toLowerCase();
  const hasPos = /(sobe|alta|avança|valoriza|lucro|supera|recorde|cresce|dividendo|aprova|desacelera inflação)/.test(lower);
  const hasNeg = /(cai|queda|recua|baixa|prejuízo|despenca|pressiona|derrete|corte de|rombo|desvaloriza)/.test(lower);
  if (hasPos && !hasNeg) return 'POSITIVO';
  if (hasNeg && !hasPos) return 'NEGATIVO';
  return 'NEUTRO';
}

async function fetchRssByQuery(query: string, ticker: string): Promise<RealNewsItem[]> {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

  const res = await fetch(rssUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 300 },
  });

  if (!res.ok) return [];

  const xml = await res.text();
  const newsItems: RealNewsItem[] = [];
  const regex = /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<pubDate>(.*?)<\/pubDate>/g;

  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = regex.exec(xml)) !== null && count < 5) {
    const rawTitle = decodeHtmlEntities(match[1].replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '').trim());
    const rawLink = match[2].trim();
    const rawDate = match[3].trim();

    const titleParts = rawTitle.split(' - ');
    const sourceName = titleParts.length > 1 ? titleParts.pop() || 'Imprensa Financeira' : 'Imprensa Financeira';
    const cleanTitle = titleParts.join(' - ');

    const formattedDate = new Date(rawDate).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const category = classifyHeadlineCategory(cleanTitle);
    const impact = classifyHeadlineImpact(cleanTitle);

    newsItems.push({
      id: `rss-${count}-${ticker}`,
      title: cleanTitle,
      summary: `Publicado por ${sourceName} em ${formattedDate}.`,
      link: rawLink,
      impact,
      impactDetail: `Consulta para ${ticker} • ${category}`,
      category,
      source: sourceName,
      pubDate: formattedDate,
    });
    count++;
  }

  return newsItems;
}

// Fetcher de Notícias Reais via RSS oficial do Google Notícias B3
async function fetchRealGoogleNews(ticker: string): Promise<RealNewsItem[]> {
  try {
    const specificQuery =
      ticker === 'DOLAR' || ticker === 'USDBRL'
        ? 'dólar câmbio PTAX hoje Brasil'
        : ticker === 'SELIC'
        ? 'taxa Selic Copom Banco Central'
        : ticker === 'IPCA'
        ? 'IPCA inflação IBGE Brasil'
        : ticker === 'IBOV'
        ? 'Ibovespa B3 bolsa hoje'
        : `${ticker} B3 ações`;

    const specificItems = await fetchRssByQuery(specificQuery, ticker);
    if (specificItems.length >= 2) {
      return specificItems;
    }

    const broaderItems = await fetchRssByQuery(`${ticker} OR Ibovespa B3`, ticker);
    return broaderItems.length > 0 ? broaderItems : specificItems;
  } catch (err) {
    console.warn('Erro ao buscar RSS de notícias reais:', err);
  }

  return [];
}

function generateFallbackQuote(ticker: string): AssetQuoteData {
  const basePrices: Record<string, { price: number; name: string; change: number }> = {
    BOVA11: { price: 162.73, name: 'iShares Ibovespa Fundo de Índice', change: 0.0 },
    PETR4: { price: 41.38, name: 'Petróleo Brasileiro S.A. - Petrobras', change: 0.0 },
    VALE3: { price: 56.93, name: 'Vale S.A.', change: 0.0 },
    BBAS3: { price: 15.39, name: 'Banco do Brasil S.A.', change: 0.0 },
    CMIG4: { price: 10.86, name: 'Cia Energética de Minas Gerais - CEMIG', change: 0.0 },
    IVVB11: { price: 461.30, name: 'iShares S&P 500 Fundo de Índice', change: 0.0 },
    MXRF11: { price: 8.51, name: 'Maxi Renda Fundo Imobiliário', change: 0.0 },
    ITUB4: { price: 38.48, name: 'Itaú Unibanco Holding S.A.', change: 0.0 },
  };

  const asset = basePrices[ticker] || { price: 100.0, name: `${ticker} - Ativo B3`, change: 0.0 };
  return {
    ticker,
    name: asset.name,
    price: asset.price,
    changePercent: asset.change,
    high: Math.round(asset.price * 1.012 * 100) / 100,
    low: Math.round(asset.price * 0.988 * 100) / 100,
    volume: 0,
    updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    source: 'Fallback',
    isFallback: true,
    unit: ticker === 'IBOV' || ticker === '^BVSP' ? 'PTS' : 'BRL',
  };
}

function generateQuantitativeAnalysis(
  ticker: string,
  quote: AssetQuoteData,
  realNews: RealNewsItem[],
  macro: MacroRatesContext
) {
  const isPositive = quote.changePercent >= 0;
  const selicStr = macro.selicMeta.toFixed(2).replace('.', ',');
  const ipcaStr = macro.ipca12m.toFixed(2).replace('.', ',');

  const defaultNews: RealNewsItem[] = [
    {
      id: 'def-1',
      title: `Ata do Copom acompanha Selic Meta em ${selicStr}% a.a.`,
      summary: 'Banco Central reforça postura de cautela monetária para assegurar a convergência do IPCA.',
      link: 'https://www.bcb.gov.br/publicacoes/atascopom',
      impact: 'NEGATIVO',
      impactDetail: 'Elevado custo de dívida reduz margens operacionais de companhias alavancadas.',
      category: 'Fiscal',
      source: 'Banco Central do Brasil',
      pubDate: 'Hoje',
    },
    {
      id: 'def-2',
      title: `Fluxo de Mercado Institucional & Liquidez em ${ticker}`,
      summary: `Negociações em ${ticker} registram volume estimado em R$ ${(quote.volume / 1000000).toFixed(1)}M no pregão.`,
      link: 'https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/cotacoes/',
      impact: isPositive ? 'POSITIVO' : 'NEUTRO',
      impactDetail: 'Ativos com alta liquidez mantêm o prêmio de risco controlado.',
      category: 'Ações/FIIs',
      source: 'B3 Oficial',
      pubDate: 'Hoje',
    },
    {
      id: 'def-3',
      title: `IPCA acumulado em 12 meses marca ${ipcaStr}% no SGS/BCB`,
      summary: 'Relatório oficial do BCB mantém papéis indexados à inflação no radar de proteção real.',
      link: 'https://www.bcb.gov.br/publicacoes/focus',
      impact: 'NEUTRO',
      impactDetail: 'Preservação de capital em papéis pós-fixados e indexados à inflação.',
      category: 'Juros/Selic',
      source: 'Banco Central do Brasil',
      pubDate: 'Hoje',
    },
  ];

  const newsListToReturn = realNews.length > 0 ? realNews : defaultNews;

  return {
    sentiment: isPositive ? 'BULLISH' : 'BEARISH',
    sentimentScore: isPositive ? 72 : 38,
    sentimentReason: `Variação do pregão de ${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}% indica ${isPositive ? 'pressão compradora e atratividade quantitativa' : 'pressão vendedora diante do custo de oportunidade da Selic'}.`,
    newsList: newsListToReturn,
    catalysts: [
      'Próxima reunião do Copom e divulgação da Ata de Política Monetária.',
      `Divulgação dos relatórios trimestrais e proventos declarados por ${ticker}.`,
    ],
    macroSummary: {
      macroDiagnosis: `A conjuntura macroeconômica brasileira reflete a taxa Selic Meta em ${selicStr}% a.a. e inflação acumulada de ${ipcaStr}% em 12 meses. Esse ambiente monetário impõe rigor na alocação de capital e na gestão de tesourarias corporativas.`,
      fixedIncomeCDI: 'Títulos pós-fixados (CDI e Tesouro Selic) oferecem rentabilidade previsível com baixíssimo risco de mercado, configurando o principal ativo defensivo de liquidez imediata.',
      fixedIncomeIPCAAndPre: 'Títulos IPCA+ oferecem proteção direta contra a inflação com juros reais elevados, demandando atenção com a marcação a mercado caso a curva DI oscile no curto prazo.',
      equityStocks: `Para ativos de renda variável como ${ticker}, o custo de oportunidade da Selic comprime múltiplos de valuation, favorecendo empresas resilientes com forte geração de caixa e dividendos.`,
      equityFIIs: 'Fundos Imobiliários (FIIs) seguem oferecendo proventos mensais isentos de Imposto de Renda, competindo diretamente com a rentabilidade real das NTN-Bs.',
    },
  };
}
