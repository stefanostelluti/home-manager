import React, { useMemo, useState } from 'react';
import { BarChart3, Layers, PieChart, Wallet } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { HomeDataset } from '../../types/models';
import { buildUnifiedLedger, formatCurrency } from '../../utils/calculations';

interface FinancialChartsProps {
  dataset: HomeDataset;
  selectedRoomFilter: string;
  onSelectRoomFilter: (zoneId: string) => void;
}

type ChartCombination = 'all' | 'pillars' | 'savings' | 'funds' | 'furniture';

interface SliceItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  color: string;
}

const DonutChart: React.FC<{
  slices: SliceItem[];
  centerLabel: string;
  centerValue: string;
  currency: string;
  isDark: boolean;
}> = ({ slices, centerLabel, centerValue, currency, isDark }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const validSlices = slices.filter((s) => s.value > 0);
  const total = validSlices.reduce((sum, s) => sum + s.value, 0);

  const radius = 72;
  const strokeWidth = 26;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;
  const arcs = validSlices.map((slice) => {
    const ratio = total > 0 ? slice.value / total : 0;
    const dashLength = ratio * circumference;
    const dashOffset = -accumulated * circumference;
    accumulated += ratio;
    return { ...slice, ratio, dashLength, dashOffset };
  });

  const activeSlice = arcs.find((a) => a.id === hoveredId) || null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
      <div className="relative w-44 h-44 sm:w-48 sm:h-48 shrink-0">
        <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={isDark ? '#292524' : '#F5F5F4'}
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => {
            const isHovered = hoveredId === arc.id;
            return (
              <circle
                key={arc.id}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, arc.dashLength - 2)} ${circumference}`}
                strokeDashoffset={arc.dashOffset}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredId(arc.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setHoveredId(isHovered ? null : arc.id)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 leading-tight">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
          <span className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
            {activeSlice ? formatCurrency(activeSlice.value, currency) : centerValue}
          </span>
          {activeSlice && (
            <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-400 tabular-nums">
              {Math.round(activeSlice.ratio * 100)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {arcs.map((arc) => {
          const pct = Math.round(arc.ratio * 100);
          const isHovered = hoveredId === arc.id;
          return (
            <button
              key={arc.id}
              type="button"
              onMouseEnter={() => setHoveredId(arc.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setHoveredId(isHovered ? null : arc.id)}
              className={`w-full text-left flex items-center justify-between gap-2 rounded-xl px-3 py-2 border transition cursor-pointer ${
                isHovered
                  ? 'border-stone-400 dark:border-stone-600 bg-stone-50 dark:bg-stone-800/80'
                  : 'border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900/50 hover:bg-stone-50/70 dark:hover:bg-stone-800/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: arc.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">
                    {arc.label}
                  </div>
                  {arc.sublabel && (
                    <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                      {arc.sublabel}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-right tabular-nums shrink-0">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  {formatCurrency(arc.value, currency)}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400">{pct}%</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const FinancialCharts: React.FC<FinancialChartsProps> = ({
  dataset,
  selectedRoomFilter,
  onSelectRoomFilter,
}) => {
  const { isDark } = useTheme();
  const [combination, setCombination] = useState<ChartCombination>('all');
  const [includeFurnitureInSavings, setIncludeFurnitureInSavings] = useState(true);
  const [includeMortgageInFunds, setIncludeMortgageInFunds] = useState(false);

  const currency = dataset.config.currency;
  const ledger = useMemo(() => buildUnifiedLedger(dataset), [dataset]);

  const analytics = useMemo(() => {
    const mortgageFinanced = dataset.financials
      .filter((f) => f.type === 'Acquisto' && f.fundingSource === 'Mutuo / Finanziamento')
      .reduce((s, f) => s + f.amount, 0);

    const acquisitionDirectEntries = dataset.financials.filter(
      (f) => f.type === 'Acquisto' && f.fundingSource !== 'Mutuo / Finanziamento'
    );
    const downPaymentTotal = acquisitionDirectEntries
      .filter((f) => f.category === 'Caparra / Anticipo')
      .reduce((s, f) => s + f.amount, 0);
    const accessoryTotal = acquisitionDirectEntries
      .filter((f) => f.category !== 'Caparra / Anticipo')
      .reduce((s, f) => s + f.amount, 0);
    const acquisitionOutOfPocketTotal = downPaymentTotal + accessoryTotal;

    const accessoryByCategoryMap = new Map<string, number>();
    for (const e of acquisitionDirectEntries) {
      if (e.category === 'Caparra / Anticipo') continue;
      accessoryByCategoryMap.set(
        e.category,
        (accessoryByCategoryMap.get(e.category) || 0) + e.amount
      );
    }

    const furnitureEffective = dataset.furniture.reduce(
      (s, f) => s + (f.actualCost > 0 ? f.actualCost : f.estimatedCost),
      0
    );
    const furnitureActual = dataset.furniture.reduce((s, f) => s + f.actualCost, 0);
    const furnitureEstimated = dataset.furniture.reduce((s, f) => s + f.estimatedCost, 0);

    const renovationsTotal = dataset.renovations.reduce(
      (s, r) => s + (r.actualCost > 0 ? r.actualCost : r.estimatedCost),
      0
    );
    const generalExpensesTotal = dataset.financials
      .filter((f) => f.type === 'Spesa Generale')
      .reduce((s, f) => s + f.amount, 0);
    const otherWorksTotal = renovationsTotal + generalExpensesTotal;

    const fundMap = new Map<string, number>();
    for (const row of ledger) {
      if (!includeMortgageInFunds && row.fundingSource === 'Mutuo / Finanziamento') continue;
      fundMap.set(row.fundingSource, (fundMap.get(row.fundingSource) || 0) + row.effectiveAmount);
    }
    const fundBars = Array.from(fundMap.entries())
      .map(([source, amount]) => ({ source, amount }))
      .sort((a, b) => b.amount - a.amount);

    const roomFurnitureBars = dataset.zones
      .map((z) => {
        const items = dataset.furniture.filter((f) => f.zoneId === z.id);
        const estimated = items.reduce((s, f) => s + f.estimatedCost, 0);
        const actual = items.reduce((s, f) => s + f.actualCost, 0);
        const effective = items.reduce(
          (s, f) => s + (f.actualCost > 0 ? f.actualCost : f.estimatedCost),
          0
        );
        return {
          zoneId: z.id,
          name: z.name,
          color: z.color,
          count: items.length,
          estimated,
          actual,
          effective,
        };
      })
      .filter((r) => r.count > 0)
      .sort((a, b) => b.effective - a.effective);

    const grandTotalOperation =
      mortgageFinanced + acquisitionOutOfPocketTotal + furnitureEffective + otherWorksTotal;

    return {
      mortgageFinanced,
      downPaymentTotal,
      accessoryTotal,
      acquisitionOutOfPocketTotal,
      accessoryByCategory: Array.from(accessoryByCategoryMap.entries())
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value),
      furnitureEffective,
      furnitureActual,
      furnitureEstimated,
      otherWorksTotal,
      grandTotalOperation,
      fundBars,
      roomFurnitureBars,
    };
  }, [dataset, ledger, includeMortgageInFunds]);

  const pillarSlices: SliceItem[] = [
    {
      id: 'mutuo',
      label: 'Finanziato con Mutuo',
      sublabel: 'Quota coperta dalla banca',
      value: analytics.mortgageFinanced,
      color: isDark ? '#78716C' : '#1C1917',
    },
    {
      id: 'acquisto_risparmi',
      label: 'Esborso Diretto Acquisto',
      sublabel: `Anticipo ${formatCurrency(analytics.downPaymentTotal, currency)} + Accessorie ${formatCurrency(analytics.accessoryTotal, currency)}`,
      value: analytics.acquisitionOutOfPocketTotal,
      color: '#EA580C',
    },
    {
      id: 'arredo',
      label: 'Arredamento',
      sublabel: `${dataset.furniture.length} elementi in casa`,
      value: analytics.furnitureEffective,
      color: '#0284C7',
    },
    {
      id: 'lavori',
      label: 'Lavori e Spese Generali',
      sublabel: 'Ristrutturazioni e utenze/polizze',
      value: analytics.otherWorksTotal,
      color: '#16A34A',
    },
  ];

  const savingsBreakdownItems: SliceItem[] = [
    {
      id: 'anticipo',
      label: 'Anticipo Immobile',
      value: analytics.downPaymentTotal,
      color: '#EA580C',
    },
    ...analytics.accessoryByCategory.map((cat, idx) => ({
      id: `acc_${idx}`,
      label: cat.label,
      value: cat.value,
      color: ['#D97706', '#0284C7', '#7C3AED', '#0D9488', '#E11D48'][idx % 5],
    })),
    ...(includeFurnitureInSavings && analytics.furnitureEffective > 0
      ? [
          {
            id: 'arredo_risparmi',
            label: 'Arredamento',
            value: analytics.furnitureEffective,
            color: '#16A34A',
          },
        ]
      : []),
  ].filter((x) => x.value > 0);

  const savingsBreakdownTotal = savingsBreakdownItems.reduce((s, x) => s + x.value, 0);
  const maxFundAmount = Math.max(...analytics.fundBars.map((b) => b.amount), 1);
  const maxRoomFurnAmount = Math.max(
    ...analytics.roomFurnitureBars.map((b) => Math.max(b.estimated, b.actual)),
    1
  );

  const showPillars = combination === 'all' || combination === 'pillars';
  const showSavings = combination === 'all' || combination === 'savings';
  const showFunds = combination === 'all' || combination === 'funds';
  const showFurniture = combination === 'all' || combination === 'furniture';

  const FUND_COLORS: Record<string, string> = {
    [dataset.config.coOwnerAName]: '#0284C7',
    [dataset.config.coOwnerBName]: '#8B5CF6',
    'Conto Condiviso': '#EA580C',
    'Altri Risparmi': '#16A34A',
    'Mutuo / Finanziamento': isDark ? '#78716C' : '#1C1917',
    'Famiglia / Regalo': '#D97706',
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            Analisi Grafica delle Spese
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Confronta Mutuo, Esborso Diretto, Fonti e Arredamento.
          </p>
        </div>

        <div className="flex overflow-x-auto no-scrollbar rounded-xl bg-stone-200/70 dark:bg-stone-900 p-1 gap-1">
          {[
            { id: 'all' as ChartCombination, label: 'Tutte' },
            { id: 'pillars' as ChartCombination, label: 'Mutuo vs Risparmi' },
            { id: 'savings' as ChartCombination, label: 'Esborso Diretto' },
            { id: 'funds' as ChartCombination, label: 'Chi Paga' },
            { id: 'furniture' as ChartCombination, label: 'Arredo Stanze' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCombination(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                combination === opt.id
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 ${
          combination === 'all' ? 'xl:grid-cols-2' : 'xl:grid-cols-1'
        } gap-4`}
      >
        {showPillars && (
          <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                Composizione Totale: Mutuo vs Risparmi vs Arredo
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Tocca o passa su una voce per evidenziare importo e percentuale.
              </p>
            </div>

            <DonutChart
              slices={pillarSlices}
              centerLabel="Totale Progetto"
              centerValue={formatCurrency(analytics.grandTotalOperation, currency)}
              currency={currency}
              isDark={isDark}
            />
          </div>
        )}

        {showSavings && (
          <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  Esborso Diretto dai Risparmi (Senza Mutuo)
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Liquidità tra anticipo casa, notaio, imposte e banca.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2.5 py-1.5 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFurnitureInSavings}
                  onChange={(e) => setIncludeFurnitureInSavings(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Includi Arredo
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Liquidità Necessaria
                </span>
                <span className="text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                  {formatCurrency(savingsBreakdownTotal, currency)}
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden flex gap-0.5">
                {savingsBreakdownItems.map((item) => {
                  const pct =
                    savingsBreakdownTotal > 0 ? (item.value / savingsBreakdownTotal) * 100 : 0;
                  return (
                    <div
                      key={item.id}
                      style={{ width: `${Math.max(1.5, pct)}%`, backgroundColor: item.color }}
                      title={`${item.label}: ${formatCurrency(item.value, currency)} (${Math.round(pct)}%)`}
                      className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {savingsBreakdownItems.map((item) => {
                const pct =
                  savingsBreakdownTotal > 0
                    ? Math.round((item.value / savingsBreakdownTotal) * 100)
                    : 0;
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2 min-w-0 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100 shrink-0">
                        {formatCurrency(item.value, currency)}{' '}
                        <span className="text-stone-400 font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.max(2, pct)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {showFunds && (
          <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  Contributo per Fonte di Finanziamento
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Confronto tra risparmi personali, conto condiviso e altri fondi.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2.5 py-1.5 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMortgageInFunds}
                  onChange={(e) => setIncludeMortgageInFunds(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Mostra Mutuo
              </label>
            </div>

            <div className="space-y-3">
              {analytics.fundBars.map((bar) => {
                const widthPct = Math.round((bar.amount / maxFundAmount) * 100);
                const totalVisible = analytics.fundBars.reduce((s, b) => s + b.amount, 0);
                const sharePct =
                  totalVisible > 0 ? Math.round((bar.amount / totalVisible) * 100) : 0;
                const color = FUND_COLORS[bar.source] || '#78716C';
                return (
                  <div key={bar.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-stone-800 dark:text-stone-200">
                        {bar.source}
                      </span>
                      <span className="tabular-nums font-bold text-stone-900 dark:text-stone-100">
                        {formatCurrency(bar.amount, currency)}{' '}
                        <span className="font-normal text-stone-400">({sharePct}%)</span>
                      </span>
                    </div>
                    <div className="h-3 rounded-lg bg-stone-100 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full rounded-lg transition-all duration-300"
                        style={{ width: `${Math.max(3, widthPct)}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {showFurniture && (
          <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                  Arredamento per Stanza
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Tocca una stanza per filtrare l’elenco Arredamento sotto.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-stone-300 dark:bg-stone-600" /> Stimato
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-600" /> Effettivo
                </span>
              </div>
            </div>

            {analytics.roomFurnitureBars.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/50 p-6 text-center">
                <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Nessuna spesa di arredamento ancora inserita
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                  Aggiungi i primi mobili per confrontare il budget stanza per stanza.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {analytics.roomFurnitureBars.map((room) => {
                  const estPct = Math.round((room.estimated / maxRoomFurnAmount) * 100);
                  const actPct = Math.round((room.actual / maxRoomFurnAmount) * 100);
                  const isSelected = selectedRoomFilter === room.zoneId;
                  return (
                    <button
                      key={room.zoneId}
                      type="button"
                      onClick={() => onSelectRoomFilter(isSelected ? 'ALL' : room.zoneId)}
                      className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/15'
                          : 'border-stone-100 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                        <span className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2 min-w-0 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: room.color }}
                          />
                          <span className="truncate">{room.name}</span>
                          <span className="font-normal text-stone-400">({room.count})</span>
                        </span>
                        <span className="tabular-nums text-[11px] shrink-0">
                          <strong className="text-sky-700 dark:text-sky-400">
                            {formatCurrency(room.actual, currency)}
                          </strong>
                          <span className="text-stone-400">
                            {' '}
                            / {formatCurrency(room.estimated, currency)}
                          </span>
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-stone-300 dark:bg-stone-600"
                            style={{ width: `${Math.max(room.estimated > 0 ? 3 : 0, estPct)}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sky-600"
                            style={{ width: `${Math.max(room.actual > 0 ? 3 : 0, actPct)}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
