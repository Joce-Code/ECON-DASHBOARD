import { describe, expect, it } from 'vitest';
import type { SimulationInput } from '@/domain/types';
import { ASSET_PRESETS } from './assetsPreset';
import { runSimulation } from './simulationEngine';

const cdb = ASSET_PRESETS.find((asset) => asset.id === 'cdb-100-cdi')!;
const tesouroSelic = ASSET_PRESETS.find((asset) => asset.id === 'tesouro-selic')!;

const baseInput: SimulationInput = {
  initialCapital: 10_000,
  monthlyDeposit: 1_000,
  months: 24,
  selicRateYearly: 0.1375,
  ipcaRateYearly: 0.0463,
  investorProfile: 'MODERADO',
  investmentGoal: 'ACUMULACAO_APOSENTADORIA',
};

describe('runSimulation', () => {
  it('gera um ponto de evolução por mês', () => {
    const result = runSimulation(cdb, baseInput);
    expect(result.monthlyBreakdown).toHaveLength(baseInput.months);
    expect(result.monthlyBreakdown.at(-1)?.month).toBe(baseInput.months);
  });

  it('soma capital inicial e aportes ao total contribuído', () => {
    const result = runSimulation(cdb, baseInput);
    expect(result.totalContributed).toBe(
      baseInput.initialCapital + baseInput.monthlyDeposit * baseInput.months
    );
  });

  it('mantém o líquido abaixo do bruto quando há IR e custódia', () => {
    const result = runSimulation(tesouroSelic, baseInput);
    expect(result.finalGrossAmount).toBeGreaterThan(result.totalContributed);
    expect(result.finalNetAmountNominal).toBeLessThan(result.finalGrossAmount);
    expect(result.finalNetAmountReal).toBeLessThan(result.finalNetAmountNominal);
    expect(result.totalIncomeTaxPaid).toBeGreaterThan(0);
    expect(result.totalB3CustodyFee).toBeGreaterThan(0);
  });

  it('desconta o IPCA composto em cada mês (método Fisher)', () => {
    const result = runSimulation(cdb, baseInput);
    const monthlyIpca = Math.pow(1 + baseInput.ipcaRateYearly, 1 / 12) - 1;

    for (const row of result.monthlyBreakdown) {
      const expectedReal = row.netAmountNominal / Math.pow(1 + monthlyIpca, row.month);
      expect(row.netAmountReal).toBeCloseTo(expectedReal, 1);
    }
  });

  it('usa consistência entre o último mês e os totais do resultado', () => {
    const result = runSimulation(cdb, baseInput);
    const lastMonth = result.monthlyBreakdown.at(-1)!;

    expect(result.finalGrossAmount).toBe(lastMonth.grossAmount);
    expect(result.finalNetAmountNominal).toBe(lastMonth.netAmountNominal);
    expect(result.finalNetAmountReal).toBe(lastMonth.netAmountReal);
    expect(Number.isFinite(result.realYieldAnnualizedPercent)).toBe(true);
    expect(result.sustainableMonthlyCashFlowReal).toBeGreaterThanOrEqual(0);
  });

  it('rejeita prazos inválidos com erro descritivo', () => {
    expect(() => runSimulation(cdb, { ...baseInput, months: 0 })).toThrow(RangeError);
    expect(() => runSimulation(cdb, { ...baseInput, months: Number.NaN })).toThrow(RangeError);
  });
});
