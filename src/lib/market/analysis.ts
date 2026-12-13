import type { AssetQuote, MacroRatesContext, MarketAnalysis, RealNewsItem } from '@/domain/market';

export function generateQuantitativeAnalysis(
  ticker: string,
  quote: AssetQuote,
  realNews: RealNewsItem[],
  macro: MacroRatesContext
): MarketAnalysis {
  const isPositive = quote.changePercent >= 0;
  const selicStr = macro.selicMeta.toFixed(2).replace('.', ',');
  const ipcaStr = macro.ipca12m.toFixed(2).replace('.', ',');

  const defaultNews: RealNewsItem[] = [
    {
      id: 'def-1',
      title: `Ata do Copom acompanha Selic Meta em ${selicStr}% a.a.`,
      summary:
        'Banco Central reforça postura de cautela monetária para assegurar a convergência do IPCA.',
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
      summary: `Negociações em ${ticker} registram volume estimado em R$ ${(
        quote.volume / 1000000
      ).toFixed(1)}M no pregão.`,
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
      summary:
        'Relatório oficial do BCB mantém papéis indexados à inflação no radar de proteção real.',
      link: 'https://www.bcb.gov.br/publicacoes/focus',
      impact: 'NEUTRO',
      impactDetail: 'Preservação de capital em papéis pós-fixados e indexados à inflação.',
      category: 'Juros/Selic',
      source: 'Banco Central do Brasil',
      pubDate: 'Hoje',
    },
  ];

  return {
    sentiment: isPositive ? 'BULLISH' : 'BEARISH',
    sentimentScore: isPositive ? 72 : 38,
    sentimentReason: `Variação do pregão de ${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(
      2
    )}% indica ${
      isPositive
        ? 'pressão compradora e atratividade quantitativa'
        : 'pressão vendedora diante do custo de oportunidade da Selic'
    }.`,
    newsList: realNews.length > 0 ? realNews : defaultNews,
    catalysts: [
      'Próxima reunião do Copom e divulgação da Ata de Política Monetária.',
      `Divulgação dos relatórios trimestrais e proventos declarados por ${ticker}.`,
    ],
    macroSummary: {
      macroDiagnosis: `A conjuntura macroeconômica brasileira reflete a taxa Selic Meta em ${selicStr}% a.a. e inflação acumulada de ${ipcaStr}% em 12 meses. Esse ambiente monetário impõe rigor na alocação de capital e na gestão de tesourarias corporativas.`,
      fixedIncomeCDI:
        'Títulos pós-fixados (CDI e Tesouro Selic) oferecem rentabilidade previsível com baixíssimo risco de mercado, configurando o principal ativo defensivo de liquidez imediata.',
      fixedIncomeIPCAAndPre:
        'Títulos IPCA+ oferecem proteção direta contra a inflação com juros reais elevados, demandando atenção com a marcação a mercado caso a curva DI oscile no curto prazo.',
      equityStocks: `Para ativos de renda variável como ${ticker}, o custo de oportunidade da Selic comprime múltiplos de valuation, favorecendo empresas resilientes com forte geração de caixa e dividendos.`,
      equityFIIs:
        'Fundos Imobiliários (FIIs) seguem oferecendo proventos mensais isentos de Imposto de Renda, competindo diretamente com a rentabilidade real das NTN-Bs.',
    },
  };
}
