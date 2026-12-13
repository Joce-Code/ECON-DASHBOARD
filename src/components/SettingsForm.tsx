'use client'

import { useActionState, useOptimistic, useState, useTransition } from 'react'
import { Trash2, Check } from 'lucide-react'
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
  { id: 'IPCA', label: 'IPCA acumulado 12 meses (%)' },
  { id: 'Selic', label: 'Selic meta (% ao ano)' },
  { id: 'Dólar', label: 'Dólar PTAX (R$)' },
  { id: 'CDI', label: 'CDI (% ao ano)' },
]

const CONDITION_LABELS: Record<string, string> = {
  '>': 'maior que',
  '<': 'menor que',
  '=': 'igual a',
}

type FormState = { status: 'idle' | 'success' | 'error'; message?: string }

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="apple-caption font-semibold block mb-1.5">
      {children}
    </label>
  )
}

export default function SettingsForm({ initialAlertRules }: { initialAlertRules: AlertRule[] }) {
  const [formState, formAction, isSaving] = useActionState<FormState, FormData>(
    async (_previous, formData) => {
      try {
        const result = await createAlertRule(formData)
        if (result.ok) {
          return {
            status: 'success',
            message: 'Alerta criado. Você será avisado por e-mail quando o limite for cruzado.',
          }
        }
        return { status: 'error', message: result.message }
      } catch (error) {
        return {
          status: 'error',
          message:
            error instanceof Error && error.message
              ? error.message
              : 'Não foi possível criar o alerta. Tente novamente em instantes.',
        }
      }
    },
    { status: 'idle' }
  )

  const [isDeleting, startDelete] = useTransition()
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [removedIds, addRemovedId] = useOptimistic<string[], string>(
    [],
    (ids, id) => [...ids, id]
  )

  const rules = initialAlertRules.filter((rule) => !removedIds.includes(rule.id))

  const handleDelete = (id: string) => {
    setDeleteError(null)
    startDelete(async () => {
      addRemovedId(id)
      try {
        await deleteAlertRule(id)
      } catch (error) {
        setDeleteError(
          error instanceof Error && error.message
            ? error.message
            : 'Não foi possível excluir a regra.'
        )
      } finally {
        setConfirmingId(null)
      }
    })
  }

  return (
    <div className="space-y-9">
      <section className="space-y-3">
        <h2 className="apple-title-3">Nova regra</h2>

        <form action={formAction} className="apple-card p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
            <div>
              <FieldLabel htmlFor="rule-indicator">Indicador</FieldLabel>
              <select id="rule-indicator" name="indicator" required className="apple-field">
                {AVAILABLE_KPIS.map((kpi) => (
                  <option key={kpi.id} value={kpi.id}>
                    {kpi.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel htmlFor="rule-condition">Condição</FieldLabel>
              <select id="rule-condition" name="condition" required className="apple-field">
                <option value=">">Maior que</option>
                <option value="<">Menor que</option>
                <option value="=">Igual a</option>
              </select>
            </div>

            <div>
              <FieldLabel htmlFor="rule-threshold">Limite</FieldLabel>
              <input
                id="rule-threshold"
                type="number"
                inputMode="decimal"
                step="0.01"
                name="threshold"
                placeholder="Ex.: 4,50"
                required
                className="apple-field font-mono"
              />
            </div>

            <div>
              <FieldLabel htmlFor="rule-email">E-mail para aviso</FieldLabel>
              <input
                id="rule-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                name="email_target"
                placeholder="voce@exemplo.com"
                required
                className="apple-field"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <p className="apple-caption max-w-[52ch]">
              A verificação roda nos dias úteis, às 9h de Brasília, sobre as séries oficiais do BCB.
            </p>
            <button type="submit" disabled={isSaving} className="apple-btn-primary shrink-0">
              {isSaving ? 'Criando…' : 'Criar alerta'}
            </button>
          </div>

          {formState.status !== 'idle' && formState.message && (
            <p
              role={formState.status === 'error' ? 'alert' : 'status'}
              className={`apple-subhead rounded-[var(--radius-md)] px-4 py-3 ${
                formState.status === 'error'
                  ? 'text-[var(--apple-red)] bg-[var(--apple-red-tint)]'
                  : 'text-[var(--apple-green)] bg-[var(--apple-green-tint)]'
              }`}
            >
              {formState.message}
            </p>
          )}
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="apple-title-3">Regras ativas</h2>

        {deleteError && (
          <p role="alert" className="apple-subhead rounded-[var(--radius-md)] px-4 py-3 text-[var(--apple-red)] bg-[var(--apple-red-tint)]">
            {deleteError}
          </p>
        )}

        <div className="apple-card overflow-hidden">
          {rules.length === 0 ? (
            <div className="p-6 space-y-1">
              <p className="apple-body font-semibold">Nenhuma regra cadastrada</p>
              <p className="apple-footnote">
                Use o formulário acima para ser avisado quando um indicador cruzar o limite que você definir.
              </p>
            </div>
          ) : (
            rules.map((rule) => {
              const confirming = confirmingId === rule.id && !isDeleting

              return (
                <div key={rule.id} className="apple-row flex-wrap sm:flex-nowrap">
                  <div className="min-w-0 space-y-1">
                    <p className="apple-body">
                      <span className="font-semibold">{rule.indicator}</span>{' '}
                      <span className="text-[var(--text-secondary)]">
                        {CONDITION_LABELS[rule.condition] ?? rule.condition}
                      </span>{' '}
                      <span className="font-mono font-semibold">
                        {Number(rule.threshold).toLocaleString('pt-BR')}
                      </span>
                    </p>
                    <p className="apple-caption break-all">{rule.email_target}</p>
                  </div>

                  {confirming ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="apple-btn-secondary !min-h-[40px]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rule.id)}
                        className="apple-btn-secondary !min-h-[40px] !text-[var(--apple-red)]"
                      >
                        <Check size={16} aria-hidden="true" />
                        <span>Excluir</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmingId(rule.id)}
                      aria-label={`Excluir regra de ${rule.indicator} para ${rule.email_target}`}
                      className="apple-btn-secondary !min-h-[40px] !px-3 !text-[var(--apple-red)] shrink-0 disabled:opacity-40"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span className="hidden sm:inline">Excluir</span>
                    </button>
                  )}
                </div>
              )
            })
          )}
        </div>

        <p className="apple-caption max-w-[70ch]">
          O envio de e-mail depende de um domínio verificado no provedor de disparo. Enquanto isso, os
          alertas chegam apenas ao endereço da conta do provedor.
        </p>
      </section>
    </div>
  )
}
