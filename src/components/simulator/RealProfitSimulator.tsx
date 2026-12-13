"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { SimulationInput } from '@/domain/types';
import { ASSET_PRESETS } from '@/lib/engine/assetsPreset';
import { runSimulation } from '@/lib/engine/simulationEngine';
import { generateSWOTForAsset } from '@/lib/analysis/swotEngine';
import { evaluateTradeoff } from '@/lib/analysis/tradeoffEngine';
import { getBcbLiveRates, BcbRatesData } from '@/lib/engine/bcbService';
import { FALLBACK_RATES } from '@/lib/constants';

import { InputForm } from './InputForm';
import { KPIOverview } from './KPIOverview';
import { EvolutionChart } from './EvolutionChart';
import { TradeoffReport } from './TradeoffReport';
import { SWOTMatrixCard } from './SWOTMatrixCard';

export default function RealProfitSimulator() {
  const [input, setInput] = useState<SimulationInput>({
    initialCapital: 50000,
    monthlyDeposit: 1500,
    months: 60,
    selicRateYearly: FALLBACK_RATES.selicYearly,
    ipcaRateYearly: FALLBACK_RATES.ipcaYearly,
    customCdiPercent: 110,
    investorProfile: 'MODERADO',
    investmentGoal: 'ACUMULACAO_APOSENTADORIA',
  });

  const [selectedAssetId, setSelectedAssetId] = useState<string>('cdb-110-cdi');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'BREAKDOWN'>('OVERVIEW');

  const [bcbData, setBcbData] = useState<BcbRatesData | null>(null);
  const [loadingBcb, setLoadingBcb] = useState<boolean>(true);

  const fetchBcbRates = async () => {
    setLoadingBcb(true);
    try {
      const live = await getBcbLiveRates();
      setBcbData(live);
      setInput((prev) => ({
        ...prev,
        selicRateYearly: live.selicRateYearly,
        ipcaRateYearly: live.ipcaRateYearly,
      }));
    } catch (err) {
      console.error('Erro ao carregar taxas BCB:', err);
    } finally {
      setLoadingBcb(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function loadInitialRates() {
      try {
        const live = await getBcbLiveRates();
        if (!cancelled) {
          setBcbData(live);
          setInput((prev) => ({
            ...prev,
            selicRateYearly: live.selicRateYearly,
            ipcaRateYearly: live.ipcaRateYearly,
          }));
        }
      } catch (err) {
        console.error('Erro ao carregar taxas BCB:', err);
      } finally {
        if (!cancelled) setLoadingBcb(false);
      }
    }
    void loadInitialRates();
    return () => {
      cancelled = true;
    };
  }, []);

  const simulationResults = useMemo(() => {
    return ASSET_PRESETS.map((asset) => runSimulation(asset, input));
  }, [input]);

  const tradeoffScores = useMemo(() => {
    return simulationResults.map((result) =>
      evaluateTradeoff(result, input.investorProfile, input.investmentGoal)
    );
  }, [simulationResults, input.investorProfile, input.investmentGoal]);

  const selectedResult = useMemo(() => {
    return simulationResults.find((r) => r.asset.id === selectedAssetId) || simulationResults[0];
  }, [simulationResults, selectedAssetId]);

  const selectedSWOT = useMemo(() => {
    return generateSWOTForAsset(selectedResult.asset, input.selicRateYearly, input.ipcaRateYearly);
  }, [selectedResult, input.selicRateYearly, input.ipcaRateYearly]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap justify-between items-end gap-5">
        <div className="space-y-1">
          <h1 className="apple-large-title">Simulador de Lucro Real</h1>
          <p className="text-[var(--text-secondary)] max-w-[62ch]" style={{ fontSize: 'var(--text-callout)', lineHeight: '21px' }}>
            Rentabilidade líquida descontando inflação (equação de Fisher), IR vigente e custódia da B3.
          </p>
        </div>

        <div className="apple-card px-5 py-3.5 flex gap-6 items-center">
          <div>
            <div className="apple-caption">Selic aplicada</div>
            <div className="font-mono font-semibold mt-0.5" style={{ fontSize: 'var(--text-headline)' }}>
              {(input.selicRateYearly * 100).toFixed(2)}% a.a.
            </div>
          </div>
          <div className="w-px h-9 bg-[var(--separator)]" aria-hidden="true" />
          <div>
            <div className="apple-caption">IPCA Focus</div>
            <div className="font-mono font-semibold text-[var(--apple-green)] mt-0.5" style={{ fontSize: 'var(--text-headline)' }}>
              {(input.ipcaRateYearly * 100).toFixed(2)}% a.a.
            </div>
          </div>
        </div>
      </header>

      <InputForm
        input={input}
        onChange={setInput}
        bcbData={bcbData}
        loadingBcb={loadingBcb}
        onRefreshBcb={fetchBcbRates}
      />

      <TradeoffReport
        results={simulationResults}
        tradeoffScores={tradeoffScores}
        selectedAssetId={selectedAssetId}
        onSelectAsset={setSelectedAssetId}
      />

      {/* Apple Segmented Control com spring interrompível */}
      <div className="inline-flex p-1 rounded-full bg-[var(--bg-tertiary)] border border-[var(--separator)]">
        {(
          [
            { id: 'OVERVIEW', label: 'Visão Geral e FOFA' },
            { id: 'BREAKDOWN', label: `Mês a mês (${selectedResult.asset.name})` },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative min-h-[44px] px-4 rounded-[var(--radius-pill)] font-medium cursor-pointer apple-pressable transition-colors ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="apple-sim-tab"
                  transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
                  className="absolute inset-0 rounded-[var(--radius-pill)] bg-[var(--bg-grouped)] shadow-sm"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'OVERVIEW' ? (
        <div className="space-y-6">
          <KPIOverview result={selectedResult} />
          <EvolutionChart result={selectedResult} />
          <SWOTMatrixCard asset={selectedResult.asset} swot={selectedSWOT} />
        </div>
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--separator)]">
            <h2 className="apple-title-3">
              Fluxo Evolutivo Mês a Mês — {selectedResult.asset.name}
            </h2>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-[var(--bg-grouped)] border-b border-[var(--separator)] text-[var(--text-secondary)] font-semibold">
                <tr>
                  <th className="py-3 px-4">Mês</th>
                  <th className="py-3 px-4">Aportes Acum.</th>
                  <th className="py-3 px-4">Montante Bruto</th>
                  <th className="py-3 px-4">IR Estimado</th>
                  <th className="py-3 px-4">Taxa B3</th>
                  <th className="py-3 px-4">Líquido Nominal</th>
                  <th className="py-3 px-4">Patrimônio Real (IPCA)</th>
                  <th className="py-3 px-4">Lucro Real Acum.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)] font-mono">
                {selectedResult.monthlyBreakdown.map((row) => (
                  <tr key={row.month} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-[var(--text-secondary)] font-sans">
                      Mês {row.month}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">
                      R$ {row.contributionsAccumulated.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">
                      R$ {row.grossAmount.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--apple-red)]">
                      R$ {row.estimatedTaxAmount.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--apple-orange)]">
                      R$ {row.b3CustodyFeeAccumulated.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--text-primary)] font-semibold">
                      R$ {row.netAmountNominal.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--accent)] font-semibold">
                      R$ {row.netAmountReal.toLocaleString('pt-BR')}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        row.realProfitAccumulated >= 0
                          ? 'text-[var(--apple-green)]'
                          : 'text-[var(--apple-red)]'
                      }`}
                    >
                      R$ {row.realProfitAccumulated.toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
