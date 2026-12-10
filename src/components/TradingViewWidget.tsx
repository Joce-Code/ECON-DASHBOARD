"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useAppleTheme } from "./AppleMotionShell";

interface SymbolOption {
  label: string;
  symbol: string;
  description: string;
}

const SYMBOLS: SymbolOption[] = [
  { label: "IBOV", symbol: "BMFBOVESPA:IBOV", description: "Índice Bovespa Oficial" },
  { label: "BOVA11", symbol: "BMFBOVESPA:BOVA11", description: "ETF Ibovespa B3" },
  { label: "USD/BRL", symbol: "FX_IDC:USDBRL", description: "Câmbio Dólar vs Real" },
  { label: "PETR4", symbol: "BMFBOVESPA:PETR4", description: "Petrobras PN" },
  { label: "VALE3", symbol: "BMFBOVESPA:VALE3", description: "Vale ON" },
  { label: "IVVB11", symbol: "BMFBOVESPA:IVVB11", description: "ETF S&P 500 B3" },
];

export default function TradingViewWidget() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BMFBOVESPA:BOVA11");
  const { theme } = useAppleTheme();

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const isDark = theme === "dark";
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      width: "100%",
      height: "440",
      symbol: selectedSymbol,
      interval: "D",
      timezone: "America/Sao_Paulo",
      theme: isDark ? "dark" : "light",
      style: "1",
      locale: "br",
      backgroundColor: isDark ? "#1B2029" : "#FFFFFF",
      gridColor: isDark ? "#252B37" : "#EFEFF4",
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: false,
      hide_volume: false,
    });

    containerRef.current.appendChild(script);
  }, [selectedSymbol, theme]);

  return (
    <div className="apple-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--separator)]">
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          Ativo no gráfico
        </span>

        <div className="inline-flex flex-wrap items-center p-1 rounded-full bg-[var(--bg-tertiary)] border border-[var(--separator)] gap-0.5">
          {SYMBOLS.map((item) => {
            const active = selectedSymbol === item.symbol;
            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => setSelectedSymbol(item.symbol)}
                title={item.description}
                className={`relative min-h-[34px] px-3 rounded-full text-xs font-mono font-semibold cursor-pointer apple-pressable transition-colors ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="apple-tv-pill"
                    transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                    className="absolute inset-0 rounded-full bg-[var(--bg-grouped)] border border-[var(--separator)] shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full h-[440px] bg-[var(--bg-grouped)]" ref={containerRef} />
    </div>
  );
}
