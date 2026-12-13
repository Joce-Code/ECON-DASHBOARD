import { getGoldKPIs, getGoldFocusMensal, getGoldFocusCopom } from "@/lib/data-pipeline/aggregators";
import { Suspense } from "react";

import TradingViewWidget from "@/components/TradingViewWidget";
import WhatIfCalculator from "@/components/WhatIfCalculator";
import KpiSection from "@/components/KpiSection";

export const dynamic = 'force-dynamic';

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-1 mb-3">
      <h2 className="apple-title-3">{title}</h2>
      <p className="apple-footnote">{subtitle}</p>
    </div>
  );
}

export default async function Page() {
  const [kpis, focusMensal, focusCopom] = await Promise.all([
    getGoldKPIs(),
    getGoldFocusMensal(),
    getGoldFocusCopom(),
  ]);

  return (
    <div className="space-y-10">
      <KpiSection kpis={kpis} nextCopom={focusCopom.reuniões?.[0]} />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <SectionHeading
            title="Projeções Focus — IPCA mensal"
            subtitle="Mediana das expectativas por mês de referência."
          />

          <div className="apple-card overflow-hidden">
            {focusMensal.error ? (
              <p className="p-4 apple-footnote text-[var(--apple-red)]">
                Não foi possível carregar as projeções mensais do IPCA.
              </p>
            ) : (
              <div>
                {focusMensal.ipca.map((v, i) => (
                  <div key={i} className="apple-row">
                    <span className="font-mono apple-subhead text-[var(--text-secondary)]">
                      {v.DataReferencia}
                    </span>
                    <span className="font-mono font-semibold apple-body text-[var(--apple-green)]">
                      {v.Mediana.toFixed(2)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <SectionHeading
            title="Curva da Selic — reuniões do Copom"
            subtitle="Expectativa de taxa básica para as próximas reuniões."
          />

          <div className="apple-card overflow-hidden">
            {focusCopom.error ? (
              <p className="p-4 apple-footnote text-[var(--apple-red)]">
                Não foi possível carregar a curva do Copom.
              </p>
            ) : (
              <div>
                {focusCopom.reuniões.map((v, i) => (
                  <div key={i} className="apple-row">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono font-semibold apple-body">{v.Reuniao}</span>
                      <span className="font-mono apple-caption">{v.Data}</span>
                    </div>
                    <span className="font-mono font-semibold apple-body text-[var(--accent)]">
                      {v.Mediana.toFixed(2)}% a.a.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section>
        <SectionHeading
          title="Sensibilidade ao câmbio"
          subtitle="Repasse de um choque cambial para inflação e juros."
        />
        <Suspense fallback={<div className="h-40 apple-card" />}>
          <WhatIfCalculator
            baseDolar={kpis.dolar?.valor}
            baseIpca={kpis.ipca?.valor}
            baseSelic={kpis.selicMeta?.valor ?? kpis.selic?.valor}
          />
        </Suspense>
      </section>

      <section>
        <SectionHeading
          title="Mercados e câmbio"
          subtitle="Gráfico diário dos principais ativos da B3."
        />
        <Suspense fallback={<div className="h-[440px] apple-card" />}>
          <TradingViewWidget />
        </Suspense>
      </section>
    </div>
  );
}
