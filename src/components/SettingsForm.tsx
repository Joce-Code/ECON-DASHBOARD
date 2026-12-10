'use client'

import { useTransition } from 'react'
import { Trash2 } from 'lucide-react'
import { createAlertRule, deleteAlertRule } from '@/app/settings/actions'

export interface AlertRule {
  id: string
  indicator: string
  condition: string
  threshold: number
  email_target: string
  created_at?: string
}

const AVAILABLE_KPIS = [
  { id: 'IPCA', label: 'IPCA Acumulado 12m (%)' },
  { id: 'Selic', label: 'Taxa Selic Meta (% a.a.)' },
  { id: 'Dólar', label: 'Dólar PTAX (R$)' },
  { id: 'CDI', label: 'Taxa CDI (%)' },
]

export default function SettingsForm({ initialAlertRules }: { initialPortfolio?: string[], initialAlertRules: AlertRule[] }) {
  const [isPending, startTransition] = useTransition()

  return (
    <div className="space-y-6">
      <section className="apple-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Nova regra de monitoramento
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            As regras são verificadas pelo cron frente às séries oficiais do SGS/BCB.
          </p>
        </div>

        <form action={createAlertRule} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="rule-indicator" className="text-xs font-medium text-[var(--text-secondary)] block">
              Indicador
            </label>
            <select
              id="rule-indicator"
              name="indicator"
              required
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] rounded-xl px-3 min-h-[44px] text-sm"
            >
              {AVAILABLE_KPIS.map(kpi => (
                <option key={kpi.id} value={kpi.id} className="bg-[var(--bg-grouped)]">{kpi.label}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="rule-condition" className="text-xs font-medium text-[var(--text-secondary)] block">
              Condição
            </label>
            <select
              id="rule-condition"
              name="condition"
              required
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] rounded-xl px-3 min-h-[44px] text-sm"
            >
              <option value=">" className="bg-[var(--bg-grouped)]">Maior que (&gt;)</option>
              <option value="<" className="bg-[var(--bg-grouped)]">Menor que (&lt;)</option>
              <option value="=" className="bg-[var(--bg-grouped)]">Igual a (=)</option>
            </select>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="rule-threshold" className="text-xs font-medium text-[var(--text-secondary)] block">
              Limite
            </label>
            <input
              id="rule-threshold"
              type="number"
              step="0.01"
              name="threshold"
              placeholder="Ex: 4.50"
              required
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] font-mono rounded-xl px-3 min-h-[44px] text-sm"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="rule-email" className="text-xs font-medium text-[var(--text-secondary)] block">
              E-mail de destino
            </label>
            <input
              id="rule-email"
              type="email"
              name="email_target"
              placeholder="voce@empresa.com"
              required
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--separator)] text-[var(--text-primary)] rounded-xl px-3 min-h-[44px] text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <button type="submit" className="apple-btn-primary w-full">
              Criar alerta
            </button>
          </div>
        </form>
      </section>

      <section className="apple-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--separator)] flex justify-between items-center">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Regras ativas ({initialAlertRules.length})
          </h3>
        </div>

        {initialAlertRules.length === 0 ? (
          <p className="p-6 text-sm text-[var(--text-secondary)]">
            Nenhuma regra cadastrada até o momento.
          </p>
        ) : (
          <div className="divide-y divide-[var(--separator)]">
            {initialAlertRules.map(rule => (
              <div key={rule.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="apple-pill apple-pill-blue font-mono">{rule.indicator}</span>
                  <span className="font-mono text-[var(--text-secondary)]">{rule.condition}</span>
                  <span className="font-mono font-semibold text-[var(--apple-green)]">{rule.threshold}</span>
                  <span className="text-[var(--text-tertiary)]">para</span>
                  <span className="text-[var(--text-primary)] font-medium">{rule.email_target}</span>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(() => {
                      void deleteAlertRule(rule.id)
                    })
                  }}
                  className="apple-btn-secondary !min-h-[36px] !px-3 !text-xs text-[var(--apple-red)]"
                  title="Excluir regra"
                >
                  <Trash2 size={14} />
                  <span>Excluir</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
