"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, Calculator, LineChart, Newspaper } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Painel", icon: LineChart },
  { href: "/news", label: "Notícias", icon: Newspaper },
  { href: "/simulator", label: "Simulador", icon: Calculator },
  { href: "/settings", label: "Alertas", icon: BellRing },
];

/**
 * Navegação principal em dois formatos: barra lateral em telas largas
 * (padrão macOS) e barra de abas na parte inferior em telas estreitas
 * (padrão iOS). Abas navegam; nunca executam ações (tab-bars.md › Best practices).
 */
export default function TopNav({ variant = "sidebar" }: { variant?: "sidebar" | "tabs" }) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  if (variant === "tabs") {
    return (
      <nav aria-label="Navegação principal" className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="tab-item"
            >
              <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Navegação principal" className="flex flex-col gap-0.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="sidebar-item"
          >
            <Icon size={19} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
