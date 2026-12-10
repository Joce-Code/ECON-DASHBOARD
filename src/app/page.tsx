import { getGoldKPIs, getGoldFocusMensal, getGoldFocusCopom } from "@/lib/data-pipeline/aggregators";
import { Suspense } from "react";

import TradingViewWidget from "@/components/TradingViewWidget";
import WhatIfCalculator from "@/components/WhatIfCalculator";
import KpiSection from "@/components/KpiSection";

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [kpis, focusMensal, focusCopom] = await Promise.all([
    getGoldKPIs(),
    getGoldFocusMensal(),
    getGoldFocusCopom(),
  ]);

  return (
    <div className="space-y-10">
      <KpiSection kpis={kpis} nextCopom={focusCopom.reuniões?.[0]} />

      {/* Boletim Focus */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Projeções Focus — IPCA Mensal
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Mediana das expectativas do mercado por mês de referência.
            </p>
          </div>

          <div className="apple-card overflow-hidden">
            {focusMensal.error ? (
              <p className="p-4 text-xs text-[var(--apple-red)]">
                Não foi possível carregar as projeções mensais do IPCA no BCB.
              </p>
            ) : (
              <div className="divide-y divide-[var(--separator)]">
                {focusMensal.ipca.map((v, i) => (
                  <div
                    key={i}
                    className="px-5 py-3.5 flex items-center justify-between text-sm hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      {v.DataReferencia}
                    </span>
                    <span className="font-mono font-semibold text-[var(--apple-green)]">
                      {v.Mediana.toFixed(2)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Curva da Selic — Reuniões do Copom
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Expectativa de taxa básica para as próximas reuniões no Boletim Focus.
            </p>
          </div>

          <div className="apple-card overflow-hidden">
            {focusCopom.error ? (
              <p className="p-4 text-xs text-[var(--apple-red)]">
                Não foi possível carregar a curva Copom do BCB.
              </p>
            ) : (
              <div className="divide-y divide-[var(--separator)]">
                {focusCopom.reuniões.map((v, i) => (
                  <div
                    key={i}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {v.Reuniao}
                      </span>
                      <span className="font-mono text-xs text-[var(--text-tertiary)]">
                        {v.Data}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[var(--accent)]">
                      {v.Mediana.toFixed(2)}% a.a.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Sensibilidade ao Câmbio
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Estimativa contínua de repasse de choque cambial para inflação e juros.
          </p>
        </div>
        <Suspense fallback={<div className="h-36 apple-card" />}>
          <WhatIfCalculator
            baseDolar={kpis.dolar?.valor}
            baseIpca={kpis.ipca?.valor}
            baseSelic={kpis.selicMeta?.valor ?? kpis.selic?.valor}
          />
        </Suspense>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Mercados e Câmbio em Tempo Real
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Gráfico diário integrado ao TradingView para acompanhar os ativos da B3.
          </p>
        </div>
        <Suspense fallback={<div className="h-[440px] apple-card" />}>
          <TradingViewWidget />
        </Suspense>
      </section>
    </div>
  );
}
