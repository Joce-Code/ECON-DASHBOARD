"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RefreshCw,
  Search,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
  X,
} from 'lucide-react';

interface AssetQuote {
  ticker: string;
  name: string;
  price: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  updatedAt: string;
  source?: string;
  isFallback?: boolean;
  unit?: 'BRL' | 'PTS';
}

interface RealNewsItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  impact: 'POSITIVO' | 'NEGATIVO' | 'NEUTRO';
  impactDetail: string;
  category: 'Fiscal' | 'Juros/Selic' | 'Ações/FIIs';
  source?: string;
  pubDate?: string;
}

interface MarketAnalysis {
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  sentimentScore: number;
  sentimentReason: string;
  newsList: RealNewsItem[];
  catalysts: string[];
  macroSummary: {
    macroDiagnosis: string;
    fixedIncomeCDI: string;
    fixedIncomeIPCAAndPre: string;
    equityStocks: string;
    equityFIIs: string;
  };
}

interface MacroContext {
  selicMeta: number;
  ipca12m: number;
  dolar?: number;
}

const MACRO_TOOLTIPS: Record<
  string,
  { title: string; concept: string; macroRelation: string; assetImpact: string }
> = {
  MACRO_GERAL: {
    title: 'Conjuntura Macro e Risco Fiscal',
    concept:
      'Avalia o equilíbrio entre política monetária (Selic), inflação (IPCA) e trajetória das contas públicas.',
    macroRelation:
      'Desequilíbrios fiscais elevam o prêmio de risco exigido na curva de juros e pressionam o câmbio.',
    assetImpact:
      'Juros reais altos favorecem pós-fixados (CDI) e NTN-Bs, comprimindo múltiplos de ações e FIIs.',
  },
  SELIC: {
    title: 'Taxa Selic Meta',
    concept: 'Taxa básica de juros da economia brasileira definida pelo Copom.',
    macroRelation:
      'Quando sobe, encarece o crédito, modera o consumo e ancora expectativas de inflação.',
    assetImpact:
      'Aumenta a rentabilidade do CDI e pressiona empresas alavancadas na bolsa.',
  },
  IPCA: {
    title: 'IPCA (Inflação Oficial)',
    concept: 'Índice oficial de inflação do país medido mensalmente pelo IBGE.',
    macroRelation:
      'Reflete a variação do custo de vida e a perda do poder de compra em 12 meses.',
    assetImpact:
      'Títulos indexados ao IPCA (NTN-B) preservam o patrimônio real contra surpresas inflacionárias.',
  },
  DOLAR: {
    title: 'Câmbio PTAX (USD/BRL)',
    concept: 'Cotação de referência diária do Dólar apurada pelo Banco Central.',
    macroRelation:
      'Dólar valorizado encarece insumos importados e combustíveis, gerando repasse de preços.',
    assetImpact:
      'Favorece exportadoras e receitas dolarizadas (PETR4, VALE3, IVVB11).',
  },
  CURVA_DI: {
    title: 'Curva DI Futuro',
    concept: 'Taxas de juros negociadas nos contratos futuros de DI na B3.',
    macroRelation:
      'Traduz a expectativa do mercado para a trajetória futura da Selic e do risco fiscal.',
    assetImpact:
      'Abertura na curva gera marcação a mercado negativa em pré-fixados e FIIs.',
  },
};

const POPULAR_TICKERS = ['BOVA11', 'PETR4', 'VALE3', 'BBAS3', 'CMIG4', 'IVVB11', 'MXRF11', 'ITUB4'];

export default function NewsPage() {
  const [selectedTicker, setSelectedTicker] = useState<string>('BOVA11');
  const [inputTicker, setInputTicker] = useState<string>('');
  const [searchZone, setSearchZone] = useState<string>('TUDO');
  const [quote, setQuote] = useState<AssetQuote | null>(null);
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null);
  const [macro, setMacro] = useState<MacroContext | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  const [selectedCategoryFacet, setSelectedCategoryFacet] = useState<string>('TODOS');
  const [selectedImpactFacet, setSelectedImpactFacet] = useState<string>('TODOS');

  const [customTags, setCustomTags] = useState<Record<string, string[]>>({});
  const [newTagInput, setNewTagInput] = useState<string>('');

  const loadAssetData = useCallback(async (ticker: string) => {
    const res = await fetch('/api/asset-news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker }),
    });
    if (!res.ok) {
      throw new Error(`Erro HTTP ${res.status} ao consultar /api/asset-news`);
    }
    return (await res.json()) as {
      quote: AssetQuote;
      analysis: MarketAnalysis;
      macro?: MacroContext;
    };
  }, []);

  const handleRefresh = useCallback(
    async (ticker: string) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await loadAssetData(ticker);
        setQuote(data.quote);
        setAnalysis(data.analysis);
        if (data.macro) setMacro(data.macro);
        localStorage.setItem('user_favorite_asset', ticker);
      } catch (err) {
        console.error('Erro ao buscar notícias do ativo:', err);
        setErrorMsg('Não foi possível atualizar os dados deste ativo agora. Tente novamente em instantes.');
      } finally {
        setLoading(false);
      }
    },
    [loadAssetData]
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      let initialTicker = 'BOVA11';
      try {
        const saved = localStorage.getItem('user_favorite_asset');
        if (saved && saved.trim()) {
          initialTicker = saved.trim().toUpperCase();
        }
      } catch {}

      if (!cancelled && initialTicker !== 'BOVA11') {
        setSelectedTicker(initialTicker);
      }

      try {
        const data = await loadAssetData(initialTicker);
        if (!cancelled) {
          setQuote(data.quote);
          setAnalysis(data.analysis);
          if (data.macro) setMacro(data.macro);
          setErrorMsg(null);
        }
      } catch (err) {
        console.error('Erro inicial ao buscar notícias:', err);
        if (!cancelled) {
          setErrorMsg('Falha ao carregar cotação e notícias iniciais.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [loadAssetData]);

  const selectTicker = (ticker: string) => {
    const clean = ticker.trim().toUpperCase();
    if (!clean) return;
    setSelectedTicker(clean);
    void handleRefresh(clean);
  };

  const activeBestBet = useMemo(() => {
    const selicStr = macro
      ? `${macro.selicMeta.toFixed(2).replace('.', ',')}% a.a.`
      : 'taxa vigente do Copom';
    const ipcaStr = macro
      ? `${macro.ipca12m.toFixed(2).replace('.', ',')}% em 12m`
      : 'acumulado oficial do IBGE';
    const dolarStr = macro?.dolar ? `R$ ${macro.dolar.toFixed(4)}` : 'cotação oficial BCB';

    const dynamicBestBets: Record<
      string,
      { title: string; subtitle: string; highlight: string; linkText: string; symbol: string }
    > = {
      SELIC: {
        title: 'Taxa Selic Oficial',
        subtitle: `Taxa meta em ${selicStr} definida pelo Copom.`,
        highlight: 'Títulos pós-fixados (CDI e Tesouro Selic) acompanham diretamente o ciclo monetário.',
        linkText: 'Ver Ibovespa no TradingView',
        symbol: 'BMFBOVESPA:IBOV',
      },
      IPCA: {
        title: 'IPCA Oficial',
        subtitle: `Inflação acumulada em ${ipcaStr}.`,
        highlight: 'Tesouro IPCA+ (NTN-B) preserva poder de compra real acima da inflação oficial.',
        linkText: 'Ver Ibovespa no TradingView',
        symbol: 'BMFBOVESPA:IBOV',
      },
      DOLAR: {
        title: 'Câmbio Dólar PTAX',
        subtitle: `Referência oficial BCB em ${dolarStr}.`,
        highlight: 'Exportadoras (PETR4, VALE3) e ETF IVVB11 reduzem exposição exclusiva ao real.',
        linkText: 'Abrir Dólar no TradingView',
        symbol: 'FX_IDC:USDBRL',
      },
      BOVA11: {
        title: 'ETF iShares Ibovespa (BOVA11)',
        subtitle: 'Replica a carteira teórica do Índice Bovespa na B3.',
        highlight: 'Principal termômetro de liquidez e fluxo institucional da bolsa brasileira.',
        linkText: 'Abrir BOVA11 no TradingView',
        symbol: 'BMFBOVESPA:BOVA11',
      },
    };

    const term = inputTicker.trim().toUpperCase() || selectedTicker.toUpperCase();
    return (
      dynamicBestBets[term] || {
        title: `Ativo ${selectedTicker}`,
        subtitle: 'Cotação diária e cobertura jornalística na B3.',
        highlight: `Acompanhe o histórico gráfico de ${selectedTicker} no TradingView.`,
        linkText: `Abrir ${selectedTicker} no TradingView`,
        symbol: `BMFBOVESPA:${selectedTicker}`,
      }
    );
  }, [inputTicker, selectedTicker, macro]);

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    const tagClean = newTagInput.startsWith('#') ? newTagInput.trim() : `#${newTagInput.trim()}`;
    setCustomTags((prev) => ({
      ...prev,
      [selectedTicker]: [...(prev[selectedTicker] || ['#favorito', '#tesouraria']), tagClean],
    }));
    setNewTagInput('');
  };

  const filteredNews = useMemo(() => {
    if (!analysis?.newsList) return [];
    let list = [...analysis.newsList];
    if (selectedCategoryFacet !== 'TODOS') {
      list = list.filter((item) => item.category === selectedCategoryFacet);
    }
    if (selectedImpactFacet !== 'TODOS') {
      list = list.filter((item) => item.impact === selectedImpactFacet);
    }
    return list;
  }, [analysis, selectedCategoryFacet, selectedImpactFacet]);

  const getTradingViewUrl = (symbol: string) => {
    if (symbol.startsWith('FX_IDC:')) {
      const fx = symbol.replace('FX_IDC:', '');
      return `https://br.tradingview.com/symbols/${fx}/`;
    }
    const clean = symbol.replace('BMFBOVESPA:', '');
    return `https://br.tradingview.com/symbols/BMFBOVESPA-${clean}/`;
  };

  const activeTooltipData = activeTooltip ? MACRO_TOOLTIPS[activeTooltip] : null;

  const formatQuotePrice = (val?: number, unit?: 'BRL' | 'PTS') => {
    if (typeof val !== 'number') return '—';
    if (unit === 'PTS') {
      return `${Math.round(val).toLocaleString('pt-BR')} pts`;
    }
    return `R$ ${val.toFixed(2)}`;
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap justify-between items-end gap-4">
        <div className="space-y-1.5">
          <h1 className="apple-large-title">Cotações e Notícias</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-[64ch]">
            Preços em tempo real da B3, matérias de portais jornalísticos e leitura macroeconômica do ativo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh(selectedTicker)}
          disabled={loading}
          className="apple-btn-primary shrink-0"
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>{loading ? 'Atualizando...' : 'Atualizar cotações'}</span>
        </button>
      </header>

      {errorMsg && (
        <div className="apple-pill apple-pill-red py-2.5 px-4 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Barra de busca estilo Spotlight / Apple Stocks */}
      <section className="apple-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch">
          <div className="flex items-center gap-2 bg-[var(--bg-tertiary)] border border-[var(--separator)] rounded-full px-4 min-h-[44px]">
            <label htmlFor="zona-busca" className="text-xs font-medium text-[var(--text-tertiary)] whitespace-nowrap">
              Escopo
            </label>
            <select
              id="zona-busca"
              value={searchZone}
              onChange={(e) => setSearchZone(e.target.value)}
              className="bg-transparent text-[var(--text-primary)] text-sm font-medium outline-none cursor-pointer"
            >
              <option value="TUDO" className="bg-[var(--bg-grouped)]">Toda a plataforma</option>
              <option value="ACOES" className="bg-[var(--bg-grouped)]">Ações e ETFs B3</option>
              <option value="NOTICIAS" className="bg-[var(--bg-grouped)]">Notícias</option>
              <option value="MACRO" className="bg-[var(--bg-grouped)]">Macroeconomia</option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (inputTicker.trim()) selectTicker(inputTicker);
            }}
            className="flex-1 flex items-center bg-[var(--bg-tertiary)] border border-[var(--separator)] rounded-full pl-4 pr-1.5 min-h-[44px] gap-2 focus-within:border-[var(--accent)] transition-colors"
          >
            <Search size={16} className="text-[var(--text-tertiary)] shrink-0" />
            <input
              type="text"
              placeholder="Buscar código B3 ou indicador (ex: BOVA11, PETR4, DOLAR)..."
              value={inputTicker}
              onChange={(e) => setInputTicker(e.target.value)}
              className="bg-transparent text-[var(--text-primary)] text-sm outline-none w-full font-mono"
            />
            <button type="submit" className="apple-btn-primary !min-h-[34px] !px-4 !text-xs shrink-0">
              Buscar
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-tertiary)] mr-1">Atalhos:</span>
          {POPULAR_TICKERS.map((t) => {
            const active = selectedTicker === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => selectTicker(t)}
                className={`min-h-[34px] px-3 rounded-full text-xs font-mono font-semibold border cursor-pointer apple-pressable transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-white border-transparent'
                    : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border-[var(--separator)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </section>

      {/* Cartão de Referência Rápida */}
      {activeBestBet && (
        <section className="apple-card p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1 max-w-[70ch]">
            <div className="flex items-center gap-2">
              <span className="apple-pill apple-pill-blue">Resumo</span>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {activeBestBet.title}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-primary)]">{activeBestBet.subtitle}</p>
            <p className="text-xs text-[var(--text-secondary)]">{activeBestBet.highlight}</p>
          </div>

          <a
            href={getTradingViewUrl(activeBestBet.symbol)}
            target="_blank"
            rel="noopener noreferrer"
            className="apple-btn-secondary shrink-0"
          >
            <span>{activeBestBet.linkText}</span>
            <ExternalLink size={14} />
          </a>
        </section>
      )}

      {/* Cotação (4 cols) + Feed de Notícias (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 space-y-5">
          <div className="apple-card p-6 space-y-5">
            <div className="flex justify-between items-start gap-2">
              <div>
                <div className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {quote?.ticker || selectedTicker}
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">
                  {quote?.name || 'Carregando...'}
                </p>
              </div>
              {quote && (
                <span
                  className={`apple-pill font-mono ${
                    quote.changePercent >= 0 ? 'apple-pill-green' : 'apple-pill-red'
                  }`}
                >
                  {quote.changePercent >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                  {quote.changePercent >= 0 ? '+' : ''}
                  {quote.changePercent.toFixed(2)}%
                </span>
              )}
            </div>

            <div>
              <div className="apple-hero-figure">
                {quote ? formatQuotePrice(quote.price, quote.unit) : 'R$ —'}
              </div>
              <p className="text-xs text-[var(--text-tertiary)] mt-2">
                {quote?.isFallback ? 'Referência offline' : `Fonte: ${quote?.source || 'Mercado'}`} •{' '}
                {quote?.updatedAt || '--:--'}
              </p>
            </div>

            <div className="apple-inset p-3.5 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[var(--text-tertiary)] block">Máxima do dia</span>
                <span className="font-mono font-semibold text-[var(--apple-green)] text-sm">
                  {formatQuotePrice(quote?.high, quote?.unit)}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-tertiary)] block">Mínima do dia</span>
                <span className="font-mono font-semibold text-[var(--apple-red)] text-sm">
                  {formatQuotePrice(quote?.low, quote?.unit)}
                </span>
              </div>
            </div>

            <a
              href={getTradingViewUrl(selectedTicker)}
              target="_blank"
              rel="noopener noreferrer"
              className="apple-btn-secondary w-full"
            >
              <span>Abrir {selectedTicker} no TradingView</span>
              <ExternalLink size={14} />
            </a>

            <div className="pt-3 border-t border-[var(--separator)] space-y-2">
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Leitura quantitativa
                </span>
                {analysis && (
                  <span
                    className={`apple-pill ${
                      analysis.sentiment === 'BULLISH' ? 'apple-pill-green' : 'apple-pill-red'
                    }`}
                  >
                    {analysis.sentiment === 'BULLISH' ? 'Compradora' : 'Vendedora'} ({analysis.sentimentScore})
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {analysis?.sentimentReason || 'Processando variação e fluxo do ativo...'}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--separator)] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">Marcadores</span>
                <span className="text-[var(--text-tertiary)]">Local</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(customTags[selectedTicker] || ['#favorito', '#tesouraria', '#b3']).map((tag, idx) => (
                  <span key={idx} className="apple-pill apple-pill-neutral font-mono">
                    {tag}
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddCustomTag} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nova tag (ex: #dividendo)"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  className="bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] text-xs px-3 min-h-[38px] rounded-full outline-none flex-1 font-mono"
                />
                <button type="submit" className="apple-btn-secondary !min-h-[38px] !px-3.5 !text-xs">
                  Adicionar
                </button>
              </form>
            </div>
          </div>
        </aside>

        <section className="lg:col-span-8 apple-card overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-wrap justify-between items-center gap-3 border-b border-[var(--separator)]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Notícias em Tempo Real
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Matérias indexadas para {selectedTicker} e mercado brasileiro.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <select
                aria-label="Filtrar por tópico"
                value={selectedCategoryFacet}
                onChange={(e) => setSelectedCategoryFacet(e.target.value)}
                className="bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-medium px-3 min-h-[38px] rounded-full cursor-pointer"
              >
                <option value="TODOS" className="bg-[var(--bg-grouped)]">Todos os tópicos</option>
                <option value="Fiscal" className="bg-[var(--bg-grouped)]">Política Fiscal</option>
                <option value="Juros/Selic" className="bg-[var(--bg-grouped)]">Juros e Selic</option>
                <option value="Ações/FIIs" className="bg-[var(--bg-grouped)]">Ações e FIIs</option>
              </select>

              <select
                aria-label="Filtrar por impacto"
                value={selectedImpactFacet}
                onChange={(e) => setSelectedImpactFacet(e.target.value)}
                className="bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-medium px-3 min-h-[38px] rounded-full cursor-pointer"
              >
                <option value="TODOS" className="bg-[var(--bg-grouped)]">Todos os impactos</option>
                <option value="POSITIVO" className="bg-[var(--bg-grouped)]">Positivo</option>
                <option value="NEGATIVO" className="bg-[var(--bg-grouped)]">Negativo</option>
                <option value="NEUTRO" className="bg-[var(--bg-grouped)]">Neutro</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-[var(--text-secondary)] space-y-2">
              <RefreshCw size={24} className="spin mx-auto text-[var(--accent)]" />
              <p className="text-sm">Buscando notícias no Google Notícias...</p>
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="py-12 text-center text-[var(--text-secondary)] text-sm">
              Nenhuma matéria encontrada para os filtros selecionados.
            </div>
          ) : (
            <div className="divide-y divide-[var(--separator)]">
              {filteredNews.map((news, idx) => (
                <article key={idx} className="p-5 sm:px-6 space-y-2 hover:bg-[var(--bg-hover)] transition-colors">
                  <div className="flex flex-wrap justify-between items-start gap-3">
                    <a
                      href={news.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-display text-[15px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors flex items-start gap-1.5 max-w-[64ch]"
                    >
                      <span>{news.title}</span>
                      <ExternalLink size={14} className="shrink-0 mt-1 opacity-70" />
                    </a>

                    <span
                      className={`apple-pill shrink-0 ${
                        news.impact === 'POSITIVO'
                          ? 'apple-pill-green'
                          : news.impact === 'NEGATIVO'
                          ? 'apple-pill-red'
                          : 'apple-pill-neutral'
                      }`}
                    >
                      {news.impact}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[70ch]">
                    {news.summary}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <span className="text-[var(--text-tertiary)]">{news.impactDetail}</span>
                    <a
                      href={news.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Ler na fonte ({news.source || 'Matéria completa'})</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Radar Macroeconômico com popover animado */}
      <section className="apple-card p-6 space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[var(--separator)] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Radar Macroeconômico
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Toque em um conceito para inspecionar sua relação entre juros, inflação e ativos.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['SELIC', 'IPCA', 'DOLAR', 'CURVA_DI', 'MACRO_GERAL'] as const).map((key) => {
              const active = activeTooltip === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTooltip(active ? null : key)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer apple-pressable transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-white border-transparent'
                      : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border-[var(--separator)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Info size={13} />
                  <span>{key === 'MACRO_GERAL' ? 'Risco Fiscal' : key}</span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTooltipData && (
            <motion.div
              key={activeTooltip}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
              className="apple-inset p-5 space-y-2 text-sm"
            >
              <div className="flex justify-between items-center">
                <strong className="font-display text-[var(--text-primary)]">
                  {activeTooltipData.title}
                </strong>
                <button
                  type="button"
                  onClick={() => setActiveTooltip(null)}
                  aria-label="Fechar explicação"
                  className="w-8 h-8 rounded-full bg-[var(--bg-grouped)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer apple-pressable"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="text-[var(--text-primary)] max-w-[72ch]">
                <strong>Conceito:</strong> {activeTooltipData.concept}
              </p>
              <p className="text-[var(--text-secondary)] max-w-[72ch]">
                <strong>Relação macro:</strong> {activeTooltipData.macroRelation}
              </p>
              <p className="text-[var(--accent)] max-w-[72ch]">
                <strong>Impacto nos ativos:</strong> {activeTooltipData.assetImpact}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Diagnóstico de Conjuntura
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {analysis?.macroSummary?.macroDiagnosis || 'Carregando conjuntura...'}
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="apple-inset p-4 space-y-2.5">
              <h4 className="font-display text-sm font-semibold text-[var(--apple-green)]">
                Renda Fixa (CDI e IPCA+)
              </h4>
              <div className="text-xs space-y-2 text-[var(--text-secondary)]">
                <p>
                  <strong className="text-[var(--text-primary)]">Pós-fixados:</strong>{' '}
                  {analysis?.macroSummary?.fixedIncomeCDI}
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">Pré e IPCA+:</strong>{' '}
                  {analysis?.macroSummary?.fixedIncomeIPCAAndPre}
                </p>
              </div>
            </div>

            <div className="apple-inset p-4 space-y-2.5">
              <h4 className="font-display text-sm font-semibold text-[var(--accent)]">
                Renda Variável ({selectedTicker} e FIIs)
              </h4>
              <div className="text-xs space-y-2 text-[var(--text-secondary)]">
                <p>
                  <strong className="text-[var(--text-primary)]">Ações e ETFs:</strong>{' '}
                  {analysis?.macroSummary?.equityStocks}
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">FIIs:</strong>{' '}
                  {analysis?.macroSummary?.equityFIIs}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
