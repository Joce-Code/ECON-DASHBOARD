import { describe, expect, it } from 'vitest';
import type { AssetTaxRules } from '@/domain/types';
import {
  calculateIncomeTaxRate,
  calculateMonthlyB3Fee,
  getRfTaxRateByDays,
} from './taxCalculator';

const rfRules = (overrides: Partial<AssetTaxRules> = {}): AssetTaxRules => ({
  taxType: 'REGRESSIVA_RF',
  b3CustodyFeeYearly: 0,
  ...overrides,
});

describe('getRfTaxRateByDays', () => {
  it.each([
    [0, 0.225],
    [180, 0.225],
    [181, 0.2],
    [360, 0.2],
    [361, 0.175],
    [720, 0.175],
    [721, 0.15],
    [1080, 0.15],
  ])('aplica a alíquota regressiva correta em %i dias', (days, expected) => {
    expect(getRfTaxRateByDays(days)).toBe(expected);
  });
});

describe('calculateIncomeTaxRate', () => {
  it('isenta ativos marcados como ISENTO', () => {
    expect(calculateIncomeTaxRate(rfRules({ taxType: 'ISENTO' }), 1)).toBe(0);
    expect(calculateIncomeTaxRate(rfRules({ taxType: 'ISENTO' }), 120)).toBe(0);
  });

  it('converte prazo em meses para dias na renda fixa', () => {
    expect(calculateIncomeTaxRate(rfRules(), 1)).toBe(0.225); // 30 dias
    expect(calculateIncomeTaxRate(rfRules(), 7)).toBe(0.2); // 210 dias
    expect(calculateIncomeTaxRate(rfRules(), 13)).toBe(0.175); // 390 dias
    expect(calculateIncomeTaxRate(rfRules(), 25)).toBe(0.15); // 750 dias
  });

  it('usa alíquotas específicas para ações e FIIs', () => {
    expect(calculateIncomeTaxRate(rfRules({ taxType: 'ACOES_SWING' }), 1)).toBe(0.15);
    expect(calculateIncomeTaxRate(rfRules({ taxType: 'FIIS' }), 1)).toBe(0.2);
  });
});

describe('calculateMonthlyB3Fee', () => {
  it('não cobra custódia quando a taxa anual é zero', () => {
    expect(calculateMonthlyB3Fee('cdb-100-cdi', 100_000, 0)).toBe(0);
  });

  it('isenta os primeiros R$ 10 mil do Tesouro Selic', () => {
    expect(calculateMonthlyB3Fee('tesouro-selic', 5_000, 0.002)).toBe(0);

    const expected = 10_000 * (Math.pow(1.002, 1 / 12) - 1);
    expect(calculateMonthlyB3Fee('tesouro-selic', 20_000, 0.002)).toBeCloseTo(expected, 6);
  });

  it('aplica a custódia sobre o montante integral em outros ativos', () => {
    const expected = 20_000 * (Math.pow(1.002, 1 / 12) - 1);
    expect(calculateMonthlyB3Fee('tesouro-prefixado', 20_000, 0.002)).toBeCloseTo(expected, 6);
  });
});
