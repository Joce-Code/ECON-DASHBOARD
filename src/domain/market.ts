export type QuoteSource = 'Yahoo Finance' | 'Brapi' | 'Fallback';

export type NewsImpact = 'POSITIVO' | 'NEGATIVO' | 'NEUTRO';

export type NewsCategory = 'Fiscal' | 'Juros/Selic' | 'Ações/FIIs';

export type MarketSentiment = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

export interface AssetQuote {
  ticker: string;
  name: string;
  price: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  updatedAt: string;
  source: QuoteSource;
  isFallback: boolean;
  unit: 'BRL' | 'PTS';
}

export interface RealNewsItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  impact: NewsImpact;
  impactDetail: string;
  category: NewsCategory;
  source: string;
  pubDate: string;
}

export interface MacroRatesContext {
  selicMeta: number;
  ipca12m: number;
  dolar?: number;
}

export interface MacroSummary {
  macroDiagnosis: string;
  fixedIncomeCDI: string;
  fixedIncomeIPCAAndPre: string;
  equityStocks: string;
  equityFIIs: string;
}

export interface MarketAnalysis {
  sentiment: MarketSentiment;
  sentimentScore: number;
  sentimentReason: string;
  newsList: RealNewsItem[];
  catalysts: string[];
  macroSummary: MacroSummary;
}
