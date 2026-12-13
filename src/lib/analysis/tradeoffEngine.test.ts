import { describe, expect, it } from 'vitest';
import type { SimulationInput } from '@/domain/types';
import { ASSET_PRESETS } from '@/lib/engine/assetsPreset';
import { runSimulation } from '@/lib/engine/simulationEngine';
import { evaluateTradeoff } from './tradeoffEngine';

const input: SimulationInput = {
  initialCapital: 50_000,
  monthlyDeposit: 1_500,
  months: 60,
  selicRateYearly: 0.1375,
  ipcaRateYearly: 0.0463,
  investorProfile: 'MODERADO',
  investmentGoal: 'ACUMULACAO_APOSENTADORIA',
};

const getResult = (id: string) => {
  const asset = ASSET_PRESETS.find((preset) => preset.id === id)!;
  return runSimulation(asset, input);
};

describe('evaluateTradeoff', () => {
  it('recomenda liquidez diária e baixa volatilidade para reserva de emergência', () => {
    const score = evaluateTradeoff(getResult('cdb-100-cdi'), 'CONSERVADOR', 'RESERVA_EMERGENCIA');
    expect(score.suitabilityScore).toBe(98);
    expect(score.suitabilityBadge).toBe('ALTAMENTE_RECOMENDADO');
    expect(score.liquidityScore).toBe(100);
  });

  it('rejeita renda variável para reserva de emergência', () => {
    const score = evaluateTradeoff(getResult('acoes-ivvb11'), 'ARROJADO', 'RESERVA_EMERGENCIA');
    expect(score.suitabilityBadge).toBe('NAO_RECOMENDADO');
    expect(score.suitabilityScore).toBe(25);
  });

  it('recomenda FIIs para geração de renda passiva', () => {
    const score = evaluateTradeoff(getResult('fiis-imobiliarios'), 'MODERADO', 'RENDA_PASSIVA');
    expect(score.suitabilityScore).toBe(95);
    expect(score.suitabilityBadge).toBe('ALTAMENTE_RECOMENDADO');
  });

  it('prioriza segurança para perfil conservador em acumulação', () => {
    const safe = evaluateTradeoff(getResult('tesouro-selic'), 'CONSERVADOR', 'ACUMULACAO_APOSENTADORIA');
    const risky = evaluateTradeoff(getResult('acoes-ivvb11'), 'CONSERVADOR', 'ACUMULACAO_APOSENTADORIA');

    expect(safe.suitabilityScore).toBeGreaterThan(risky.suitabilityScore);
    expect(safe.suitabilityBadge).toBe('ALTAMENTE_RECOMENDADO');
    expect(risky.suitabilityBadge).toBe('ATENCAO');
  });

  it('mantém os scores dentro de 0–100', () => {
    for (const asset of ASSET_PRESETS) {
      const result = runSimulation(asset, input);
      const score = evaluateTradeoff(result, 'MODERADO', 'RENDA_PASSIVA');
      for (const value of [
        score.liquidityScore,
        score.riskScore,
        score.returnScore,
        score.suitabilityScore,
      ]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });
});
