"use client";
import React from 'react';
import { AssetPreset, SWOTItem } from '@/domain/types';

interface Props {
  asset: AssetPreset;
  swot: SWOTItem;
}

export const SWOTMatrixCard: React.FC<Props> = ({ asset, swot }) => {
  const quadrants = [
    {
      title: 'Forças',
      items: swot.strengths,
      color: 'text-[var(--apple-green)]',
    },
    {
      title: 'Oportunidades',
      items: swot.opportunities,
      color: 'text-[var(--accent)]',
    },
    {
      title: 'Fraquezas',
      items: swot.weaknesses,
      color: 'text-[var(--apple-orange)]',
    },
    {
      title: 'Ameaças',
      items: swot.threats,
      color: 'text-[var(--apple-red)]',
    },
  ];

  return (
    <div className="apple-card p-6 space-y-5">
      <div>
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Matriz FOFA / SWOT — {asset.name}
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Leitura estratégica do ativo frente ao patamar atual de Selic e inflação.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quadrants.map((q) => (
          <div key={q.title} className="apple-inset p-4 space-y-2.5">
            <h3 className={`font-display text-sm font-semibold ${q.color}`}>{q.title}</h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              {q.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[var(--text-tertiary)] select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
