"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { Sun, Moon } from "lucide-react";
import TopNav from "./TopNav";

type ThemeMode = "dark" | "light";

const ThemeContext = createContext<{
  theme: ThemeMode;
  toggleTheme: () => void;
}>({
  theme: "dark",
  toggleTheme: () => {},
});

export function useAppleTheme() {
  return useContext(ThemeContext);
}

export default function AppleMotionShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useEffect(() => {
    let cancelled = false;
    async function syncTheme() {
      try {
        const saved = localStorage.getItem("focus_theme") as ThemeMode | null;
        if (saved === "light" || saved === "dark") {
          if (!cancelled) {
            setTheme(saved);
            document.documentElement.setAttribute("data-theme", saved);
          }
          return;
        }
        const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)").matches;
        const resolved: ThemeMode = prefersLight ? "light" : "dark";
        if (!cancelled) {
          setTheme(resolved);
          document.documentElement.setAttribute("data-theme", resolved);
        }
      } catch {}
    }
    void syncTheme();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("focus_theme", next);
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <MotionConfig reducedMotion="user">
        {/* Barra superior translúcida flutuante (material Apple) */}
        <header className="apple-chrome sticky top-0 z-30">
          <div className="max-w-[1340px] mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 py-1 text-[var(--text-primary)] apple-pressable"
            >
              <span
                className="w-7 h-7 rounded-[8px] flex items-center justify-center bg-[var(--accent)] text-white shadow-sm"
                aria-hidden="true"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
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

            <div className="flex items-center gap-2.5 max-w-full">
              <TopNav />

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Mudar para aparência clara" : "Mudar para aparência escura"}
                title={theme === "dark" ? "Aparência clara" : "Aparência escura"}
                className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] border border-[var(--separator)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-hover)] apple-pressable cursor-pointer shrink-0"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-[1340px] mx-auto px-4 sm:px-8 py-7 sm:py-9 w-full flex-grow">
          {children}
        </main>

        <footer className="border-t border-[var(--separator)] mt-10">
          <div className="max-w-[1340px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-[var(--text-tertiary)]">
            <span className="font-medium text-[var(--text-secondary)]">
              Focus Tracker • Observabilidade Econômica e Simulação Real
            </span>
            <span>
              Dados ao vivo: Banco Central do Brasil (SGS / Focus), Yahoo Finance (B3) e Google Notícias.
            </span>
          </div>
        </footer>
      </MotionConfig>
    </ThemeContext.Provider>
  );
}
