"use client";
import React from 'react';
import { SimulationResult } from '@/domain/types';
import { useAppleTheme } from '@/components/AppleMotionShell';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

interface Props {
  result: SimulationResult;
}

export const EvolutionChart: React.FC<Props> = ({ result }) => {
  const { theme } = useAppleTheme();
  const isDark = theme === 'dark';

  const data = result.monthlyBreakdown.map((item) => ({
    month: `Mês ${item.month}`,
    Aportes: item.contributionsAccumulated,
    'Líquido Nominal': item.netAmountNominal,
    'Patrimônio Real (IPCA)': item.netAmountReal,
  }));

  const formatBRL = (value: number) => {
    if (value >= 1000000) return `R$ ${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `R$ ${(value / 1000).toFixed(0)}k`;
    return `R$ ${value}`;
  };

  const accentColor = isDark ? '#0A84FF' : '#0071E3';
  const greenColor = isDark ? '#30D158' : '#248A3D';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
  const axisColor = isDark ? '#A1A1A6' : '#515154';

  return (
    <div className="apple-card p-6 space-y-5">
      <div>
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Evolução Patrimonial — {result.asset.name}
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Comparativo entre aportes acumulados, resgate líquido nominal e poder de compra real (IPCA).
        </p>
      </div>

      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={accentColor} stopOpacity={0.32} />
                <stop offset="95%" stopColor={accentColor} stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={greenColor} stopOpacity={0.22} />
                <stop offset="95%" stopColor={greenColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
            <YAxis stroke={axisColor} fontSize={12} tickFormatter={formatBRL} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? 'rgba(27, 32, 41, 0.94)' : 'rgba(255, 255, 255, 0.95)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.1)',
                borderRadius: '12px',
                color: isDark ? '#F5F5F7' : '#1D1D1F',
                fontSize: '12px',
              }}
              formatter={(value) => [
                new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  Number(value ?? 0)
                ),
              ]}
            />
            <Legend wrapperStyle={{ paddingTop: '14px', fontSize: '12px' }} />
            <Area
              type="monotone"
              dataKey="Patrimônio Real (IPCA)"
              stroke={accentColor}
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorReal)"
            />
            <Area
              type="monotone"
              dataKey="Líquido Nominal"
              stroke={greenColor}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorNet)"
            />
            <Area
              type="monotone"
              dataKey="Aportes"
              stroke={axisColor}
              strokeWidth={1.75}
              strokeDasharray="4 4"
              fillOpacity={0}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
