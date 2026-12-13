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
        <h2 className="apple-title-3">
          Matriz de trade-off
        </h2>
        <p className="apple-footnote mt-0.5">
          Selecione um ativo para ver patrimônio real, evolução e análise FOFA.
        </p>
      </div>

      {/* Telas estreitas: um cartão por ativo, sem rolagem lateral */}
      <div className="md:hidden">
        {results.map((res) => {
          const tradeoff = tradeoffScores.find((t) => t.assetId === res.asset.id);
          const isSelected = res.asset.id === selectedAssetId;

          return (
            <button
              key={res.asset.id}
              type="button"
              onClick={() => onSelectAsset(res.asset.id)}
              aria-pressed={isSelected}
              className={`w-full text-left px-5 py-4 border-b border-[var(--separator)] last:border-b-0 apple-pressable cursor-pointer ${
                isSelected ? 'bg-[var(--accent-tint)]' : 'hover:bg-[var(--bg-hover)]'
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="min-w-0">
                  <p className="apple-body font-semibold">{res.asset.name}</p>
                  <p className="apple-caption mt-0.5">
                    Liquidez D+{res.asset.liquidityDays}
                    {res.asset.fgcProtection ? ' • Com FGC' : ''}
                  </p>
                </div>

                {tradeoff && (
                  <span className={`apple-pill ${getBadgeClass(tradeoff.suitabilityBadge)} self-start`}>
                    {tradeoff.suitabilityBadge.replace(/_/g, ' ')} ({tradeoff.suitabilityScore})
                  </span>
                )}
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                <div>
                  <dt className="apple-caption">Patrimônio real</dt>
                  <dd className="font-mono font-semibold text-[var(--accent)] mt-0.5">
                    {formatBRL(res.finalNetAmountReal)}
                  </dd>
                </div>
                <div>
                  <dt className="apple-caption">Taxa real ao ano</dt>
                  <dd
                    className={`font-mono font-semibold mt-0.5 ${
                      res.realYieldAnnualizedPercent >= 0
                        ? 'text-[var(--apple-green)]'
                        : 'text-[var(--apple-red)]'
                    }`}
                  >
                    {res.realYieldAnnualizedPercent >= 0 ? '+' : ''}
                    {res.realYieldAnnualizedPercent.toFixed(2)}%
                  </dd>
                </div>
                <div>
                  <dt className="apple-caption">Montante bruto</dt>
                  <dd className="font-mono mt-0.5">{formatBRL(res.finalGrossAmount)}</dd>
                </div>
                <div>
                  <dt className="apple-caption">Renda mensal real</dt>
                  <dd className="font-mono mt-0.5">
                    {formatBRL(res.sustainableMonthlyCashFlowReal)}
                  </dd>
                </div>
                <div>
                  <dt className="apple-caption">IR efetivo</dt>
                  <dd
                    className={`font-mono font-semibold mt-0.5 ${
                      res.effectiveTaxRatePercent === 0
                        ? 'text-[var(--apple-green)]'
                        : 'text-[var(--apple-orange)]'
                    }`}
                  >
                    {res.effectiveTaxRatePercent === 0
                      ? 'Isento'
                      : `${res.effectiveTaxRatePercent.toFixed(1)}%`}
                  </dd>
                </div>
                <div className="flex items-end">
                  <span className="apple-caption font-semibold text-[var(--accent)]">
                    {isSelected ? 'Selecionado' : 'Toque para analisar'}
                  </span>
                </div>
              </dl>
            </button>
          );
        })}
      </div>

      {/* Telas largas: tabela comparativa */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--separator)] text-[var(--text-secondary)]">
            <tr className="whitespace-nowrap">
              <th className="py-3 px-4 apple-caption font-semibold">Ativo</th>
              <th className="py-3 px-4 apple-caption font-semibold">Montante bruto</th>
              <th className="py-3 px-4 apple-caption font-semibold">IR efetivo</th>
              <th className="py-3 px-4 apple-caption font-semibold">Patrimônio real</th>
              <th className="py-3 px-4 apple-caption font-semibold">Taxa real a.a.</th>
              <th className="py-3 px-4 apple-caption font-semibold">Renda natural /mês</th>
              <th className="py-3 px-4 apple-caption font-semibold">Adequação</th>
              <th className="py-3 px-4 apple-caption font-semibold text-right">Seleção</th>
            </tr>
          </thead>
          <tbody>
            {results.map((res) => {
              const tradeoff = tradeoffScores.find((t) => t.assetId === res.asset.id);
              const isSelected = res.asset.id === selectedAssetId;

              return (
                <tr
                  key={res.asset.id}
                  onClick={() => onSelectAsset(res.asset.id)}
                  className={`cursor-pointer transition-colors border-b border-[var(--separator)] last:border-b-0 ${
                    isSelected ? 'bg-[var(--accent-tint)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[var(--text-primary)]">{res.asset.name}</div>
                    <div className="apple-caption">
                      Liquidez D+{res.asset.liquidityDays} {res.asset.fgcProtection ? '• Com FGC' : ''}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-[var(--text-primary)] font-mono whitespace-nowrap">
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

                  <td className="py-3.5 px-4 font-semibold text-[var(--accent)] font-mono whitespace-nowrap">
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

                  <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)] font-mono whitespace-nowrap">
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
                      className={`min-h-[36px] px-3.5 rounded-[var(--radius-pill)] font-semibold cursor-pointer apple-pressable whitespace-nowrap ${
                        isSelected
                          ? 'bg-[var(--accent-fill)] text-white'
                          : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                      }`}
                      style={{ fontSize: 'var(--text-subhead)' }}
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
