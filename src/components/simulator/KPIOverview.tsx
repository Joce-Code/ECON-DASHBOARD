"use client";
import React from 'react';
import { SimulationResult } from '@/domain/types';

interface Props {
  result: SimulationResult;
}

export const KPIOverview: React.FC<Props> = ({ result }) => {
  const formatBRL = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 apple-card p-6 flex flex-col justify-between">
        <div>
          <span className="text-xs font-semibold text-[var(--accent)]">
            Patrimônio Real (IPCA descontado)
          </span>
          <div className="mt-3 apple-hero-figure">
            {formatBRL(result.finalNetAmountReal)}
          </div>
        </div>
        <div className="mt-6 pt-3 border-t border-[var(--separator)] text-xs text-[var(--text-secondary)]">
          Total aportado:{' '}
          <strong className="text-[var(--text-primary)] font-mono">
            {formatBRL(result.totalContributed)}
          </strong>
        </div>
      </div>

      <div className="lg:col-span-7 apple-card divide-y divide-[var(--separator)] flex flex-col justify-between">
        <div className="px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Fluxo de Caixa &ldquo;Ativo Natural&rdquo;
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              Retirada mensal real sem consumir o principal
            </div>
          </div>
          <div className="font-mono text-xl font-bold text-[var(--apple-green)]">
            {formatBRL(result.sustainableMonthlyCashFlowReal)} /mês
          </div>
        </div>

        <div className="px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Rentabilidade Real Total
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              Taxa real anualizada:{' '}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {result.realYieldAnnualizedPercent.toFixed(2)}% a.a.
              </span>
            </div>
          </div>
          <div
            className={`font-mono text-xl font-bold ${
              result.realYieldTotalPercent >= 0
                ? 'text-[var(--apple-green)]'
                : 'text-[var(--apple-red)]'
            }`}
          >
            {result.realYieldTotalPercent >= 0 ? '+' : ''}
            {result.realYieldTotalPercent.toFixed(2)}%
          </div>
        </div>

        <div className="px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Imposto de Renda Estimado
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              Alíquota efetiva sobre o rendimento:{' '}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {result.effectiveTaxRatePercent.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="font-mono text-xl font-bold text-[var(--text-primary)]">
            {formatBRL(result.totalIncomeTaxPaid)}
          </div>
        </div>
      </div>
    </div>
  );
};
