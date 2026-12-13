import { describe, expect, it } from 'vitest';
import {
  classifyHeadlineCategory,
  classifyHeadlineImpact,
  decodeHtmlEntities,
} from './news';
import { mapTickerToYahooSymbol } from './quotes';

describe('classifyHeadlineCategory', () => {
  it('identifica pautas fiscais', () => {
    expect(classifyHeadlineCategory('Haddad anuncia corte de gastos e novo arcabouço')).toBe(
      'Fiscal'
    );
  });

  it('identifica pautas de juros e inflação', () => {
    expect(classifyHeadlineCategory('Copom mantém a Selic em 13,75% ao ano')).toBe('Juros/Selic');
    expect(classifyHeadlineCategory('IPCA desacelera em novembro, diz IBGE')).toBe('Juros/Selic');
  });

  it('usa Ações/FIIs como categoria padrão', () => {
    expect(classifyHeadlineCategory('Petrobras aprova dividendos extraordinários')).toBe(
      'Ações/FIIs'
    );
  });
});

describe('classifyHeadlineImpact', () => {
  it('marca manchetes positivas', () => {
    expect(classifyHeadlineImpact('Ibovespa sobe 2% e supera recorde')).toBe('POSITIVO');
  });

  it('marca manchetes negativas', () => {
    expect(classifyHeadlineImpact('Dólar despenca e bolsa recua com risco fiscal')).toBe('NEGATIVO');
  });

  it('marca manchetes ambíguas ou neutras como neutras', () => {
    expect(classifyHeadlineImpact('Copom divulga calendário de reuniões')).toBe('NEUTRO');
    expect(classifyHeadlineImpact('Mercado acompanha pregão sem direção definida')).toBe('NEUTRO');
  });
});

describe('decodeHtmlEntities', () => {
  it('converte as entidades usadas pelo RSS do Google', () => {
    expect(decodeHtmlEntities('Selic &amp; IPCA &quot;em alta&quot; &#39;hoje&#39;')).toBe(
      'Selic & IPCA "em alta" \'hoje\''
    );
  });
});

describe('mapTickerToYahooSymbol', () => {
  it.each([
    ['PETR4', 'PETR4.SA'],
    ['BOVA11', 'BOVA11.SA'],
    ['IBOV', '^BVSP'],
    ['^BVSP', '^BVSP'],
    ['DOLAR', 'BRL=X'],
    ['BRL=X', 'BRL=X'],
    ['IVVB11.SA', 'IVVB11.SA'],
  ])('converte %s em %s', (ticker, expected) => {
    expect(mapTickerToYahooSymbol(ticker)).toBe(expected);
  });
});
