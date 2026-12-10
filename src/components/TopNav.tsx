"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

const NAV_ITEMS = [
  { href: "/", label: "Painel", shortLabel: "Painel" },
  { href: "/news", label: "Cotações e Notícias", shortLabel: "Notícias" },
  { href: "/simulator", label: "Simulador Real", shortLabel: "Simulador" },
  { href: "/settings", label: "Alertas", shortLabel: "Alertas" },
];

export default function TopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="inline-flex items-center p-1 rounded-full bg-[var(--bg-tertiary)] border border-[var(--separator)] overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative min-h-[36px] px-2.5 sm:px-4 rounded-full flex items-center text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors apple-pressable ${
              isActive
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="apple-nav-pill"
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                className="absolute inset-0 rounded-full bg-[var(--bg-grouped)] border border-[var(--separator)] shadow-sm"
              />
            )}
            <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
            <span className="relative z-10 hidden sm:inline">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
