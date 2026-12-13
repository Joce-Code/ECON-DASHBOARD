"use client";
import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { FALLBACK_MACRO } from "@/lib/constants";

interface WhatIfCalculatorProps {
  baseDolar?: number;
  baseIpca?: number;
  baseSelic?: number;
}

export default function WhatIfCalculator({
  baseDolar = FALLBACK_MACRO.dolar,
  baseIpca = FALLBACK_MACRO.ipca12m,
  baseSelic = FALLBACK_MACRO.selicMeta,
}: WhatIfCalculatorProps) {
  const initialDolar = Number(baseDolar.toFixed(2));
  const [dolar, setDolar] = useState(initialDolar);

  const { ipcaProj, selicProj, deltaDolar } = useMemo(() => {
    const deltaCambio = dolar - baseDolar;
    const ipcaChoque = deltaCambio * (0.15 / 0.10);
    const selicChoque = ipcaChoque > 0 ? ipcaChoque * (0.25 / 0.15) : 0;

    return {
      deltaDolar: deltaCambio,
      ipcaProj: Number((baseIpca + ipcaChoque).toFixed(2)),
      selicProj: Number((baseSelic + selicChoque).toFixed(2)),
    };
  }, [dolar, baseDolar, baseIpca, baseSelic]);

  const minDolar = Math.max(3.5, Number((baseDolar - 1.0).toFixed(2)));
  const maxDolar = Number((baseDolar + 1.0).toFixed(2));
  const isModified = Math.abs(dolar - initialDolar) > 0.01;

  return (
    <div className="apple-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      <div className="lg:col-span-6 space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <label htmlFor="cambio-choque" className="text-sm font-semibold text-[var(--text-primary)]">
            Simular câmbio PTAX (USD/BRL)
          </label>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[var(--text-tertiary)]">
              Base: R$ {baseDolar.toFixed(2)}
            </span>
            {isModified && (
              <button
                type="button"
                onClick={() => setDolar(initialDolar)}
                className="apple-pill apple-pill-blue cursor-pointer apple-pressable"
              >
                <RotateCcw size={11} />
                <span>Restaurar</span>
              </button>
            )}
          </div>
        </div>

        <input
          id="cambio-choque"
          type="range"
          min={minDolar}
          max={maxDolar}
          step="0.05"
          value={dolar}
          onChange={(e) => setDolar(Number(e.target.value))}
          className="w-full accent-[var(--accent)] cursor-pointer h-6"
        />

        <div className="flex items-baseline justify-between">
          <div className="font-mono text-2xl font-bold text-[var(--text-primary)]">
            R$ {dolar.toFixed(2)}
          </div>
          <span
            className={`apple-pill font-mono ${
              deltaDolar > 0.01
                ? "apple-pill-red"
                : deltaDolar < -0.01
                ? "apple-pill-green"
                : "apple-pill-neutral"
            }`}
          >
            {deltaDolar >= 0 ? "+" : ""}
            {deltaDolar.toFixed(2)} vs PTAX
          </span>
        </div>
      </div>

      <div className="lg:col-span-6 grid grid-cols-2 gap-6 lg:border-l lg:border-[var(--separator)] lg:pl-8">
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">IPCA 12m projetado</p>
          <p
            className={`font-mono text-2xl sm:text-3xl font-bold mt-1.5 ${
              ipcaProj > 4.5 ? "text-[var(--apple-red)]" : "text-[var(--apple-green)]"
            }`}
          >
            {ipcaProj.toFixed(2)}%
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Teto da meta: 4,50%</p>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">Selic implícita</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1.5">
            {selicProj.toFixed(2)}%
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Taxa anualizada (a.a.)</p>
        </div>
      </div>
    </div>
  );
}
