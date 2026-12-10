"use client";
import React from 'react';
import { SimulationInput, InvestorProfile, InvestmentGoal } from '@/domain/types';
import { BcbRatesData } from '@/lib/engine/bcbService';
import { RefreshCw } from 'lucide-react';

interface Props {
  input: SimulationInput;
  onChange: (updated: SimulationInput) => void;
  bcbData: BcbRatesData | null;
  loadingBcb: boolean;
  onRefreshBcb: () => void;
}

export const InputForm: React.FC<Props> = ({
  input,
  onChange,
  bcbData,
  loadingBcb,
  onRefreshBcb,
}) => {
  const handleNumberChange = (field: keyof SimulationInput, value: number) => {
    onChange({ ...input, [field]: value });
  };

  return (
    <div className="apple-card p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[var(--separator)] pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Parâmetros da Simulação
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Taxas Selic e IPCA sincronizadas com as séries oficiais do Banco Central (SGS e Boletim Focus).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {bcbData?.source === 'BCB_LIVE' ? (
            <span className="apple-pill apple-pill-green">BCB Focus / SGS Ao Vivo</span>
          ) : (
            <span className="apple-pill apple-pill-orange">Taxas Padrão / Manual</span>
          )}

          <button
            type="button"
            onClick={onRefreshBcb}
            disabled={loadingBcb}
            className="apple-btn-secondary !min-h-[38px] !text-xs"
          >
            <RefreshCw size={13} className={loadingBcb ? 'spin' : ''} />
            <span>{loadingBcb ? 'Consultando BCB...' : 'Sincronizar BCB'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <label htmlFor="sim-capital" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Capital Inicial (R$)
          </label>
          <input
            id="sim-capital"
            type="number"
            value={input.initialCapital}
            onChange={(e) => handleNumberChange('initialCapital', Math.max(0, Number(e.target.value)))}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-mono font-semibold text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="sim-aporte" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Aporte Mensal (R$)
          </label>
          <input
            id="sim-aporte"
            type="number"
            value={input.monthlyDeposit}
            onChange={(e) => handleNumberChange('monthlyDeposit', Math.max(0, Number(e.target.value)))}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-mono font-semibold text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="sim-prazo" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Prazo ({Math.round((input.months / 12) * 10) / 10} anos / {input.months} meses)
          </label>
          <input
            id="sim-prazo"
            type="range"
            min={1}
            max={360}
            step={1}
            value={input.months}
            onChange={(e) => handleNumberChange('months', Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer mt-2"
          />
          <div className="flex justify-between text-[11px] font-mono text-[var(--text-tertiary)] mt-1">
            <span>1m</span>
            <span>10a</span>
            <span>30a</span>
          </div>
        </div>

        <div>
          <label htmlFor="sim-selic" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Taxa Selic (% a.a.)
          </label>
          <input
            id="sim-selic"
            type="number"
            step="0.10"
            value={(input.selicRateYearly * 100).toFixed(2)}
            onChange={(e) => handleNumberChange('selicRateYearly', Number(e.target.value) / 100)}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-mono font-semibold text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="sim-ipca" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            IPCA Estimado (% a.a.)
          </label>
          <input
            id="sim-ipca"
            type="number"
            step="0.10"
            value={(input.ipcaRateYearly * 100).toFixed(2)}
            onChange={(e) => handleNumberChange('ipcaRateYearly', Number(e.target.value) / 100)}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-mono font-semibold text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="sim-perfil" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Perfil de Investidor
          </label>
          <select
            id="sim-perfil"
            value={input.investorProfile}
            onChange={(e) => onChange({ ...input, investorProfile: e.target.value as InvestorProfile })}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-medium text-sm outline-none cursor-pointer"
          >
            <option value="CONSERVADOR" className="bg-[var(--bg-grouped)]">Conservador (Baixa Volatilidade)</option>
            <option value="MODERADO" className="bg-[var(--bg-grouped)]">Moderado (Equilibrado)</option>
            <option value="ARROJADO" className="bg-[var(--bg-grouped)]">Arrojado (Busca Ganho Real Elevado)</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="sim-objetivo" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Objetivo Principal
          </label>
          <select
            id="sim-objetivo"
            value={input.investmentGoal}
            onChange={(e) => onChange({ ...input, investmentGoal: e.target.value as InvestmentGoal })}
            className="w-full px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-medium text-sm outline-none cursor-pointer"
          >
            <option value="RESERVA_EMERGENCIA" className="bg-[var(--bg-grouped)]">Reserva de Emergência (Liquidez D+0)</option>
            <option value="RENDA_PASSIVA" className="bg-[var(--bg-grouped)]">Geração de Renda Mensal (Ativo Natural)</option>
            <option value="ACUMULACAO_APOSENTADORIA" className="bg-[var(--bg-grouped)]">Acumulação e Aposentadoria (Longo Prazo)</option>
          </select>
        </div>

        {/* % do CDI Personalizado */}
        <div className="sm:col-span-2 lg:col-span-4 apple-inset p-4 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <label htmlFor="sim-cdi-pct" className="text-sm font-semibold text-[var(--text-primary)]">
              CDB Personalizado (% do CDI)
            </label>
            <span className="apple-pill apple-pill-blue font-mono">
              {input.customCdiPercent || 110}% do CDI (
              {((input.selicRateYearly - 0.001) * ((input.customCdiPercent || 110) / 100) * 100).toFixed(2)}% a.a. bruto)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <input
                id="sim-cdi-pct"
                type="number"
                step="1"
                min="50"
                max="300"
                value={input.customCdiPercent || 110}
                onChange={(e) => handleNumberChange('customCdiPercent', Math.max(1, Number(e.target.value)))}
                className="w-24 px-3 min-h-[40px] rounded-xl bg-[var(--bg-grouped)] border border-[var(--separator)] text-[var(--text-primary)] font-mono font-bold text-sm outline-none focus:border-[var(--accent)]"
              />
              <span className="text-xs font-medium text-[var(--text-secondary)]">% do CDI</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[80, 100, 110, 120, 130, 140, 150, 200].map((pct) => {
                const active = (input.customCdiPercent || 110) === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleNumberChange('customCdiPercent', pct)}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-mono font-semibold border cursor-pointer apple-pressable transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-white border-transparent'
                        : 'bg-[var(--bg-grouped)] text-[var(--text-secondary)] border-[var(--separator)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
