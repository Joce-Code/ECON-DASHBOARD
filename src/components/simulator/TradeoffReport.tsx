"use client";
import React from 'react';
import { SimulationResult, TradeoffScore } from '@/domain/types';

interface Props {
  results: SimulationResult[];
  tradeoffScores: TradeoffScore[];
  selectedAssetId: string;
  onSelectAsset: (assetId: string) => void;
}

export const TradeoffReport: React.FC<Props> = ({
  results,
  tradeoffScores,
  selectedAssetId,
  onSelectAsset,
}) => {
  const formatBRL = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const getBadgeClass = (badge: TradeoffScore['suitabilityBadge']) => {
    switch (badge) {
      case 'ALTAMENTE_RECOMENDADO':
        return 'apple-pill-green';
      case 'ADEQUADO':
        return 'apple-pill-blue';
      case 'ATENCAO':
        return 'apple-pill-orange';
      case 'NAO_RECOMENDADO':
        return 'apple-pill-red';
    }
  };

  return (
    <div className="apple-card overflow-hidden">
      <div className="px-6 py-4 border-b border-[var(--separator)]">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Matriz Comparativa de Trade-off
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Toque em uma opção para detalhar patrimônio real, curva evolutiva e matriz FOFA.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--separator)] text-[var(--text-secondary)] text-xs font-medium">
            <tr>
              <th className="py-3 px-4">Ativo</th>
              <th className="py-3 px-4">Montante Bruto</th>
              <th className="py-3 px-4">IR Efetivo</th>
              <th className="py-3 px-4">Patrimônio Real</th>
              <th className="py-3 px-4">Taxa Real a.a.</th>
              <th className="py-3 px-4">Ativo Natural (/mês)</th>
              <th className="py-3 px-4">Adequação</th>
              <th className="py-3 px-4 text-right">Seleção</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--separator)]">
            {results.map((res) => {
              const tradeoff = tradeoffScores.find((t) => t.assetId === res.asset.id);
              const isSelected = res.asset.id === selectedAssetId;

              return (
                <tr
                  key={res.asset.id}
                  onClick={() => onSelectAsset(res.asset.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-[var(--accent-tint)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[var(--text-primary)]">{res.asset.name}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">
                      Liquidez D+{res.asset.liquidityDays} {res.asset.fgcProtection ? '• Com FGC' : ''}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-[var(--text-primary)] font-mono">
                    {formatBRL(res.finalGrossAmount)}
                  </td>

                  <td className="py-3.5 px-4 font-mono">
                    <span
                      className={
                        res.effectiveTaxRatePercent === 0
                          ? 'text-[var(--apple-green)] font-semibold'
                          : 'text-[var(--apple-orange)] font-semibold'
                      }
                    >
                      {res.effectiveTaxRatePercent === 0
                        ? 'ISENTO'
                        : `${res.effectiveTaxRatePercent.toFixed(1)}%`}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-[var(--accent)] font-mono">
                    {formatBRL(res.finalNetAmountReal)}
                  </td>

                  <td
                    className={`py-3.5 px-4 font-semibold font-mono ${
                      res.realYieldAnnualizedPercent >= 0
                        ? 'text-[var(--apple-green)]'
                        : 'text-[var(--apple-red)]'
                    }`}
                  >
                    {res.realYieldAnnualizedPercent >= 0 ? '+' : ''}
                    {res.realYieldAnnualizedPercent.toFixed(2)}%
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)] font-mono">
                    {formatBRL(res.sustainableMonthlyCashFlowReal)}
                  </td>

                  <td className="py-3.5 px-4">
                    {tradeoff && (
                      <span className={`apple-pill ${getBadgeClass(tradeoff.suitabilityBadge)}`}>
                        {tradeoff.suitabilityBadge.replace(/_/g, ' ')} ({tradeoff.suitabilityScore})
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold cursor-pointer apple-pressable ${
                        isSelected
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--separator)]'
                      }`}
                    >
                      {isSelected ? 'Selecionado' : 'Analisar'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
