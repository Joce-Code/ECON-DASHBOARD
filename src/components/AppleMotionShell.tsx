"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import TopNav from "./TopNav";

type ColorScheme = "dark" | "light";

const ColorSchemeContext = createContext<{ theme: ColorScheme }>({ theme: "light" });

/**
 * Esquema de cores efetivo, usado pelos gráficos (Recharts/TradingView) que
 * precisam de valores concretos. O app segue a aparência do sistema
 * (dark-mode.md › Best practices) — não há alternador manual.
 */
export function useAppleTheme() {
  return useContext(ColorSchemeContext);
}

const DATA_SOURCES = "BCB (SGS / Focus), Yahoo Finance e Google Notícias";

export default function AppleMotionShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ColorScheme>("light");

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return;
    const sync = () => setTheme(query.matches ? "dark" : "light");
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return (
    <ColorSchemeContext.Provider value={{ theme }}>
      <MotionConfig reducedMotion="user">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[10px] focus:bg-[var(--bg-elevated)] focus:text-[var(--text-primary)] focus:shadow-lg"
        >
          Ir para o conteúdo
        </a>

        <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
          {/* Barra lateral — telas largas */}
          <aside className="app-sidebar hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-dvh lg:py-6 lg:px-4 lg:gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[var(--text-primary)] apple-pressable"
            >
              <span
                className="w-8 h-8 rounded-[9px] flex items-center justify-center bg-[var(--accent-fill)] text-white"
                aria-hidden="true"
              >
                <svg width="17" height="17" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M2.5 11.5L6 8L9 10L13.5 4.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="font-display font-semibold text-[17px] tracking-[-0.02em]">
                Focus Tracker
              </span>
            </Link>

            <TopNav variant="sidebar" />

            <div className="mt-auto px-3 space-y-1">
              <p className="text-[var(--text-tertiary)]" style={{ fontSize: "var(--text-caption-1)" }}>
                Fontes de dados
              </p>
              <p className="text-[var(--text-secondary)] leading-[18px]" style={{ fontSize: "var(--text-footnote)" }}>
                {DATA_SOURCES}
              </p>
            </div>
          </aside>

          <div className="flex min-h-dvh flex-col pb-[calc(env(safe-area-inset-bottom)+76px)] lg:pb-0">
            {/* Barra superior — telas estreitas */}
            <header className="apple-chrome sticky top-0 z-30 lg:hidden">
              <div className="px-4 min-h-[52px] flex items-center">
                <Link href="/" className="flex items-center gap-2.5 text-[var(--text-primary)]">
                  <span
                    className="w-7 h-7 rounded-[8px] flex items-center justify-center bg-[var(--accent-fill)] text-white"
                    aria-hidden="true"
                  >
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M2.5 11.5L6 8L9 10L13.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="font-display font-semibold text-[17px] tracking-[-0.02em]">
                    Focus Tracker
                  </span>
                </Link>
              </div>
            </header>

            <main
              id="conteudo"
              className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1020px]"
            >
              {children}
            </main>

            <footer className="hidden lg:block px-10 pb-6 text-[var(--text-tertiary)]" style={{ fontSize: "var(--text-caption-1)" }}>
              Focus Tracker • Observabilidade macroeconômica do Brasil
            </footer>
          </div>
        </div>

        {/* Barra de abas — telas estreitas */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 apple-chrome pb-[env(safe-area-inset-bottom)]">
          <div className="px-2 py-1">
            <TopNav variant="tabs" />
          </div>
        </div>
      </MotionConfig>
    </ColorSchemeContext.Provider>
  );
}
