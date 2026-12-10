'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { SlidersHorizontal, X, Check } from 'lucide-react'
import type { FocusDataItem, GoldKPIsData } from '@/lib/data-pipeline/aggregators'

const AVAILABLE_KPIS = [
  { id: 'Selic Meta', label: 'Taxa Selic Meta (Copom)' },
  { id: 'IPCA', label: 'IPCA Acumulado 12 meses' },
  { id: 'Dólar', label: 'Dólar Comercial (PTAX)' },
  { id: 'Selic', label: 'Taxa Selic Over' },
  { id: 'CDI', label: 'Taxa CDI (Mês / Base 252)' },
  { id: 'IPCA Meta', label: 'Meta de Inflação CMN' },
]

interface KpiSectionProps {
  kpis: GoldKPIsData
  nextCopom?: FocusDataItem
}

export default function KpiSection({ kpis, nextCopom }: KpiSectionProps) {
  const [activeKpis, setActiveKpis] = useState<string[]>([
    'Selic Meta',
    'IPCA',
    'Dólar',
    'Selic',
    'CDI',
  ])
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadPortfolio() {
      try {
        const local = localStorage.getItem('focus_portfolio')
        if (local && !cancelled) {
          const parsed = JSON.parse(local)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setActiveKpis(parsed)
          }
        }
      } catch {}
    }
    void loadPortfolio()
    return () => {
      cancelled = true
    }
  }, [])

  const toggleKpi = (id: string) => {
    const next = activeKpis.includes(id)
      ? activeKpis.filter((k) => k !== id)
      : [...activeKpis, id]

    setActiveKpis(next)
    try {
      localStorage.setItem('focus_portfolio', JSON.stringify(next))
    } catch {}
  }

  if (kpis.error) {
    return (
      <section className="apple-card p-6 border-l-4 border-l-[var(--apple-red)]">
        <p className="font-semibold text-[var(--apple-red)]">
          Não foi possível ler os indicadores do Banco Central (SGS).
        </p>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Os servidores do BCB oscilaram na requisição atual. Recarregue a página em alguns instantes.
        </p>
      </section>
    )
  }

  const formatDelta = (delta?: string, suffix = '') => {
    if (!delta) return 'Sem leitura anterior'
    const num = Number(delta)
    if (num === 0) return 'Estável'
    return `${num > 0 ? '+' : ''}${delta}${suffix}`
  }

  const groupedRows = [
    activeKpis.includes('IPCA') && {
      id: 'IPCA',
      name: 'IPCA acumulado 12m',
      sub: `Ref. ${kpis.ipca?.data || '—'}`,
      value: kpis.ipca ? `${kpis.ipca.valor.toFixed(2)}%` : '—',
      delta: formatDelta(kpis.ipca?.delta, ' p.p.'),
      pillTone: Number(kpis.ipca?.delta) > 0 ? 'red' : 'green',
    },
    activeKpis.includes('Dólar') && {
      id: 'Dólar',
      name: 'Dólar PTAX venda',
      sub: `Ref. ${kpis.dolar?.data || '—'}`,
      value: kpis.dolar ? `R$ ${kpis.dolar.valor.toFixed(4)}` : '—',
      delta: formatDelta(kpis.dolar?.delta),
      pillTone: Number(kpis.dolar?.delta) > 0 ? 'red' : 'green',
    },
    activeKpis.includes('Selic') && {
      id: 'Selic',
      name: 'Taxa Selic Over',
      sub: `Ref. ${kpis.selic?.data || '—'}`,
      value: kpis.selic ? `${kpis.selic.valor.toFixed(2)}% a.a.` : '—',
      delta: formatDelta(kpis.selic?.delta, ' p.p.'),
      pillTone: 'neutral',
    },
    activeKpis.includes('CDI') && {
      id: 'CDI',
      name: 'Taxa CDI (base 252)',
      sub: kpis.cdi
        ? `Parcial no mês (${kpis.cdi.data}): ${kpis.cdi.valor.toFixed(2)}%`
        : '—',
      value: kpis.cdi?.anual
        ? `${kpis.cdi.anual.toFixed(2)}% a.a.`
        : kpis.cdi
        ? `${kpis.cdi.valor.toFixed(2)}% mês`
        : '—',
      delta: 'Anualizado B3/BCB',
      pillTone: 'green',
    },
    activeKpis.includes('IPCA Meta') && {
      id: 'IPCA Meta',
      name: 'Meta de inflação CMN',
      sub: `Banda ${kpis.ipcaMeta?.tolMin.toFixed(2)}% a ${kpis.ipcaMeta?.tolMax.toFixed(2)}%`,
      value: `${(kpis.ipcaMeta?.valor || 3.0).toFixed(2)}%`,
      delta: 'Alvo oficial',
      pillTone: 'blue',
    },
  ].filter(Boolean) as Array<{
    id: string
    name: string
    sub: string
    value: string
    delta: string
    pillTone: 'green' | 'red' | 'blue' | 'neutral'
  }>

  const showAnchor = activeKpis.includes('Selic Meta') || groupedRows.length === 0

  return (
    <>
      <motion.section
        animate={{ scale: isModalOpen ? 0.985 : 1, opacity: isModalOpen ? 0.85 : 1 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
        className="space-y-6 origin-top"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="apple-large-title">Boletim Econômico</h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-[62ch]">
              Indicadores oficiais do Banco Central (SGS) e expectativas do Relatório Focus em tempo real.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="apple-btn-secondary shrink-0"
          >
            <SlidersHorizontal size={15} />
            <span>Personalizar séries</span>
          </button>
        </div>

        {kpis.partialError && (
          <div className="apple-pill apple-pill-orange py-2 px-3.5 text-xs">
            Alguma série secundária do Banco Central oscilou momentaneamente; as principais estão atualizadas.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {showAnchor && (
            <div className="lg:col-span-5 apple-card p-6 sm:p-7 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    Selic Meta (Copom)
                  </span>
                  <span className="apple-pill apple-pill-neutral font-mono">
                    {kpis.selicMeta?.data ? `Vigente até ${kpis.selicMeta.data}` : '—'}
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="apple-hero-figure">
                    {kpis.selicMeta ? `${kpis.selicMeta.valor.toFixed(2)}%` : '—'}
                  </span>
                  <span className="text-lg font-medium text-[var(--text-secondary)]">a.a.</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="apple-pill apple-pill-blue font-mono">
                    {formatDelta(kpis.selicMeta?.delta, ' p.p.')}
                  </span>
                  <span className="text-xs text-[var(--text-tertiary)]">
                    Taxa básica oficial BCB
                  </span>
                </div>
              </div>

              <div className="mt-7 pt-4 border-t border-[var(--separator)] grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-[var(--text-tertiary)]">Próximo Copom</div>
                  <div className="font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                    {nextCopom ? `${nextCopom.Reuniao} (${nextCopom.Mediana}%)` : 'Agenda BCB'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-tertiary)]">Meta CMN</div>
                  <div className="font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                    {(kpis.ipcaMeta?.valor || 3).toFixed(2)}% ±1,5
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-tertiary)]">Coleta Focus</div>
                  <div className="font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                    {nextCopom?.Data || 'Semanal'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Lista agrupada estilo iOS/Stocks */}
          <div className={`${showAnchor ? 'lg:col-span-7' : 'lg:col-span-12'} apple-card overflow-hidden flex flex-col justify-center`}>
            {groupedRows.length === 0 ? (
              <div className="p-6 text-sm text-[var(--text-secondary)]">
                Nenhuma série secundária ativa. Toque em &ldquo;Personalizar séries&rdquo; para exibir os indicadores.
              </div>
            ) : (
              <div className="divide-y divide-[var(--separator)]">
                {groupedRows.map((row) => {
                  const pillClass =
                    row.pillTone === 'green'
                      ? 'apple-pill-green'
                      : row.pillTone === 'red'
                      ? 'apple-pill-red'
                      : row.pillTone === 'blue'
                      ? 'apple-pill-blue'
                      : 'apple-pill-neutral'

                  return (
                    <div
                      key={row.id}
                      className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                          {row.name}
                        </div>
                        <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{row.sub}</div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-semibold text-base sm:text-lg text-[var(--text-primary)]">
                          {row.value}
                        </span>
                        <span className={`apple-pill ${pillClass} font-mono hidden sm:inline-flex`}>
                          {row.delta}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Sheet translúcida arrastável 1:1 com física de mola (WWDC Fluid Interfaces) */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="sheet-kpis-title"
              initial={{ y: 64, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.36 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 260 }}
              dragElastic={{ top: 0.08, bottom: 0.45 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 420) {
                  setIsModalOpen(false)
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="apple-sheet w-full sm:max-w-md p-6 space-y-5 rounded-b-none sm:rounded-b-[22px]"
            >
              {/* Alça física para arrastar */}
              <div className="flex justify-center sm:hidden -mt-2 mb-1">
                <span className="w-10 h-1 rounded-full bg-[var(--text-tertiary)]/50" />
              </div>

              <div className="flex justify-between items-center">
                <h2 id="sheet-kpis-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Personalizar séries
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Fechar"
                  className="w-9 h-9 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] apple-pressable cursor-pointer"
                >
                  <X size={17} />
                </button>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Toque nos indicadores do BCB que deseja manter visíveis no painel principal. Arraste para baixo para fechar.
              </p>

              <div className="apple-inset divide-y divide-[var(--separator)] overflow-hidden">
                {AVAILABLE_KPIS.map((kpi) => {
                  const checked = activeKpis.includes(kpi.id)
                  return (
                    <button
                      key={kpi.id}
                      type="button"
                      onClick={() => toggleKpi(kpi.id)}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[var(--bg-hover)] apple-pressable cursor-pointer min-h-[44px]"
                    >
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {kpi.label}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[var(--accent)] text-white'
                            : 'border border-[var(--text-tertiary)]/50 bg-transparent'
                        }`}
                      >
                        {checked && <Check size={14} strokeWidth={2.5} />}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[var(--text-tertiary)]">
                  Salvo neste navegador
                </span>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="apple-btn-primary"
                >
                  Concluir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
