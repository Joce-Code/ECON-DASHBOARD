'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { SlidersHorizontal, X, Check } from 'lucide-react'
import type { FocusDataItem, GoldKPIsData } from '@/lib/data-pipeline/aggregators'

const AVAILABLE_KPIS = [
  { id: 'Selic Meta', label: 'Taxa Selic Meta (Copom)' },
  { id: 'IPCA', label: 'IPCA acumulado 12 meses' },
  { id: 'Dólar', label: 'Dólar PTAX' },
  { id: 'Selic', label: 'Taxa Selic Over' },
  { id: 'CDI', label: 'Taxa CDI' },
  { id: 'IPCA Meta', label: 'Meta de inflação (CMN)' },
]

interface KpiSectionProps {
  kpis: GoldKPIsData
  nextCopom?: FocusDataItem
}

const GAUGE_MAX = 8

/** Medidor da inflação contra a banda da meta: a assinatura visual do painel. */
function InflationBand({ ipca, meta }: { ipca?: number; meta: { valor: number; tolMin: number; tolMax: number } }) {
  const value = typeof ipca === 'number' ? ipca : 0
  const pct = Math.min(100, Math.max(0, (value / GAUGE_MAX) * 100))
  const bandStart = (meta.tolMin / GAUGE_MAX) * 100
  const bandWidth = ((meta.tolMax - meta.tolMin) / GAUGE_MAX) * 100
  const targetPct = (meta.valor / GAUGE_MAX) * 100
  const inside = value >= meta.tolMin && value <= meta.tolMax

  return (
    <figure className="m-0 space-y-2.5">
      <div
        className="relative h-2 rounded-full bg-[var(--bg-tertiary)]"
        role="img"
        aria-label={`IPCA acumulado 12 meses em ${value.toFixed(2)}%, contra meta de ${meta.valor.toFixed(2)}% e banda de ${meta.tolMin.toFixed(2)}% a ${meta.tolMax.toFixed(2)}%`}
      >
        {/* Banda de tolerância */}
        <div
          className="absolute inset-y-0 rounded-[3px] bg-[var(--apple-green-tint)]"
          style={{ left: `${bandStart}%`, width: `${bandWidth}%` }}
        />
        {/* Alvo central */}
        <div
          className="absolute -top-1 -bottom-1 w-[1.5px] bg-[var(--apple-green)] opacity-70"
          style={{ left: `calc(${targetPct}% - 0.75px)` }}
        />
        {/* Marcador do valor atual */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[var(--bg-grouped)] border-[3px] shadow-sm transition-[left] duration-500 ease-out"
          style={{
            left: `${pct}%`,
            borderColor: inside ? 'var(--apple-green)' : 'var(--apple-red)',
          }}
        />
      </div>

      <figcaption className="flex items-center justify-between text-[var(--text-secondary)]" style={{ fontSize: 'var(--text-caption-1)' }}>
        <span className="font-mono">0%</span>
        <span className="font-mono">
          Banda {meta.tolMin.toFixed(2)}–{meta.tolMax.toFixed(2)}%
        </span>
        <span className="font-mono">{GAUGE_MAX}%</span>
      </figcaption>
    </figure>
  )
}

export default function KpiSection({ kpis, nextCopom }: KpiSectionProps) {
  const [activeKpis, setActiveKpis] = useState<string[]>([
    'Selic Meta',
    'IPCA',
    'Dólar',
    'Selic',
    'CDI',
  ])
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  useEffect(() => {
    // Lê a preferência salva depois da primeira pintura (fonte externa: localStorage).
    const frame = requestAnimationFrame(() => {
      try {
        const local = localStorage.getItem('focus_portfolio')
        if (!local) return
        const parsed = JSON.parse(local)
        if (Array.isArray(parsed) && parsed.length > 0) setActiveKpis(parsed)
      } catch {}
    })
    return () => cancelAnimationFrame(frame)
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
      <section className="apple-card p-6 space-y-2">
        <p className="apple-body font-semibold text-[var(--apple-red)]">
          Não foi possível ler os indicadores do Banco Central.
        </p>
        <p className="apple-subhead text-[var(--text-secondary)]">
          As séries do SGS oscilaram nesta requisição. Atualize a página em alguns instantes.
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

  const rows = [
    activeKpis.includes('IPCA') && {
      id: 'IPCA',
      name: 'IPCA acumulado 12m',
      sub: `Referência ${kpis.ipca?.data || '—'}`,
      value: kpis.ipca ? `${kpis.ipca.valor.toFixed(2)}%` : '—',
      delta: formatDelta(kpis.ipca?.delta, ' p.p.'),
      tone: (Number(kpis.ipca?.delta) > 0 ? 'red' : 'green') as 'red' | 'green',
    },
    activeKpis.includes('Dólar') && {
      id: 'Dólar',
      name: 'Dólar PTAX',
      sub: `Referência ${kpis.dolar?.data || '—'}`,
      value: kpis.dolar ? `R$ ${kpis.dolar.valor.toFixed(4)}` : '—',
      delta: formatDelta(kpis.dolar?.delta),
      tone: (Number(kpis.dolar?.delta) > 0 ? 'red' : 'green') as 'red' | 'green',
    },
    activeKpis.includes('Selic') && {
      id: 'Selic',
      name: 'Selic Over',
      sub: `Referência ${kpis.selic?.data || '—'}`,
      value: kpis.selic ? `${kpis.selic.valor.toFixed(2)}% a.a.` : '—',
      delta: formatDelta(kpis.selic?.delta, ' p.p.'),
      tone: 'neutral' as const,
    },
    activeKpis.includes('CDI') && {
      id: 'CDI',
      name: 'CDI',
      sub: kpis.cdi
        ? `Parcial de ${kpis.cdi.data}: ${kpis.cdi.valor.toFixed(2)}%`
        : '—',
      value: kpis.cdi?.anual
        ? `${kpis.cdi.anual.toFixed(2)}% a.a.`
        : kpis.cdi
          ? `${kpis.cdi.valor.toFixed(2)}% no mês`
          : '—',
      delta: 'Anualizado',
      tone: 'neutral' as const,
    },
    activeKpis.includes('IPCA Meta') && {
      id: 'IPCA Meta',
      name: 'Meta de inflação',
      sub: `Banda de ${kpis.ipcaMeta?.tolMin.toFixed(2)}% a ${kpis.ipcaMeta?.tolMax.toFixed(2)}%`,
      value: `${(kpis.ipcaMeta?.valor || 3).toFixed(2)}%`,
      delta: 'Alvo do CMN',
      tone: 'blue' as const,
    },
  ].filter(Boolean) as Array<{
    id: string
    name: string
    sub: string
    value: string
    delta: string
    tone: 'green' | 'red' | 'blue' | 'neutral'
  }>

  const showHero = activeKpis.includes('Selic Meta') || rows.length === 0
  const meta = kpis.ipcaMeta ?? { valor: 3, tolMin: 1.5, tolMax: 4.5 }

  return (
    <>
      <section className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="apple-large-title">Boletim Econômico</h1>
            <p className="apple-callout text-[var(--text-secondary)] max-w-[60ch]" style={{ fontSize: 'var(--text-callout)', lineHeight: '21px' }}>
              Indicadores oficiais do Banco Central e expectativas do Relatório Focus.
            </p>
          </div>

          <button type="button" onClick={() => setIsSheetOpen(true)} className="apple-btn-secondary shrink-0">
            <SlidersHorizontal size={17} aria-hidden="true" />
            <span>Personalizar séries</span>
          </button>
        </header>

        {kpis.partialError && (
          <p className="apple-subhead text-[var(--apple-orange)] rounded-[var(--radius-md)] bg-[var(--apple-orange-tint)] px-4 py-3">
            Alguma série secundária do Banco Central oscilou; as principais estão atualizadas.
          </p>
        )}

        <div className="apple-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Inflação contra a meta — assinatura do painel */}
            <div className={`p-6 sm:p-7 space-y-5 ${showHero ? 'lg:col-span-7 lg:border-r lg:border-[var(--separator)]' : 'lg:col-span-12'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="apple-subhead font-semibold text-[var(--text-secondary)]">
                    IPCA acumulado 12 meses
                  </h2>
                  <p className="apple-caption mt-0.5">Referência {kpis.ipca?.data ?? '—'}</p>
                </div>
                <span className={`apple-pill ${Number(kpis.ipca?.delta) > 0 ? 'apple-pill-red' : 'apple-pill-green'} font-mono`}>
                  {formatDelta(kpis.ipca?.delta, ' p.p.')}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="apple-hero-figure">
                  {kpis.ipca ? kpis.ipca.valor.toFixed(2) : '—'}
                </span>
                <span className="font-display text-[var(--text-title-2)] text-[var(--text-secondary)]">%</span>
              </div>

              <InflationBand ipca={kpis.ipca?.valor} meta={meta} />

              <p className="apple-footnote">
                Meta de {meta.valor.toFixed(2)}% com tolerância de 1,5 ponto. Fora da banda, o Banco Central
                precisa explicar o desvio em carta aberta.
              </p>
            </div>

            {/* Selic e agenda do Copom */}
            {showHero && (
              <div className="p-6 sm:p-7 space-y-5 lg:col-span-5">
                <div>
                  <h2 className="apple-subhead font-semibold text-[var(--text-secondary)]">
                    Selic meta
                  </h2>
                  <p className="apple-caption mt-0.5">
                    {kpis.selicMeta?.data ? `Vigente até ${kpis.selicMeta.data}` : 'Definida pelo Copom'}
                  </p>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="apple-hero-figure">
                    {kpis.selicMeta ? kpis.selicMeta.valor.toFixed(2) : '—'}
                  </span>
                  <span className="font-display text-[var(--text-title-2)] text-[var(--text-secondary)]">%</span>
                  <span className="apple-subhead text-[var(--text-secondary)] ml-1">ao ano</span>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-[var(--separator)]">
                  <div>
                    <dt className="apple-caption">Próxima reunião</dt>
                    <dd className="font-mono apple-subhead font-semibold mt-0.5">
                      {nextCopom ? `${nextCopom.Reuniao} · ${nextCopom.Mediana.toFixed(2)}%` : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="apple-caption">Coleta Focus</dt>
                    <dd className="font-mono apple-subhead font-semibold mt-0.5">
                      {nextCopom?.Data || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="apple-caption">Selic Over</dt>
                    <dd className="font-mono apple-subhead font-semibold mt-0.5">
                      {kpis.selic ? `${kpis.selic.valor.toFixed(2)}%` : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="apple-caption">CDI anualizado</dt>
                    <dd className="font-mono apple-subhead font-semibold mt-0.5">
                      {kpis.cdi?.anual ? `${kpis.cdi.anual.toFixed(2)}%` : '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {/* Demais séries em lista agrupada */}
          {rows.length > 0 && (
            <div className="border-t border-[var(--separator)]">
              {rows.map((row) => {
                const pillClass =
                  row.tone === 'green'
                    ? 'apple-pill-green'
                    : row.tone === 'red'
                      ? 'apple-pill-red'
                      : row.tone === 'blue'
                        ? 'apple-pill-blue'
                        : 'apple-pill-neutral'

                return (
                  <div key={row.id} className="apple-row">
                    <div className="min-w-0">
                      <p className="apple-body font-semibold">{row.name}</p>
                      <p className="apple-caption line-clamp-2">{row.sub}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-semibold text-[var(--text-headline)] whitespace-nowrap">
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
      </section>

      {/* Folha de personalização */}
      <AnimatePresence>
        {isSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsSheetOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="sheet-kpis-title"
              initial={{ y: 64, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.36 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 240 }}
              dragElastic={{ top: 0.05, bottom: 0.4 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 420) setIsSheetOpen(false)
              }}
              onClick={(e) => e.stopPropagation()}
              className="apple-sheet w-full sm:max-w-md p-5 pb-6 space-y-4 rounded-b-none sm:rounded-b-[22px]"
            >
              <div className="flex justify-center sm:hidden -mt-1">
                <span className="w-9 h-1 rounded-full bg-[var(--separator)]" />
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="sheet-kpis-title" className="apple-title-3">
                    Personalizar séries
                  </h2>
                  <p className="apple-footnote mt-1">A escolha fica salva neste navegador.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSheetOpen(false)}
                  aria-label="Fechar"
                  className="w-11 h-11 -mr-2 -mt-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] apple-pressable cursor-pointer"
                >
                  <X size={19} aria-hidden="true" />
                </button>
              </div>

              <div className="apple-inset overflow-hidden">
                {AVAILABLE_KPIS.map((kpi) => {
                  const checked = activeKpis.includes(kpi.id)
                  return (
                    <button
                      key={kpi.id}
                      type="button"
                      onClick={() => toggleKpi(kpi.id)}
                      aria-pressed={checked}
                      className="apple-row w-full text-left cursor-pointer apple-pressable hover:bg-[var(--bg-hover)]"
                    >
                      <span className="apple-body">{kpi.label}</span>
                      <span className="w-6 h-6 flex items-center justify-center text-[var(--accent)]">
                        {checked && <Check size={18} strokeWidth={2.5} aria-hidden="true" />}
                      </span>
                    </button>
                  )
                })}
              </div>

              <button type="button" onClick={() => setIsSheetOpen(false)} className="apple-btn-primary w-full">
                Concluir
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
