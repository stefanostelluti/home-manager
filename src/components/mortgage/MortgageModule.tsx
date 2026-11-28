import React, { useMemo, useState } from 'react';
import { Calendar, Edit3, Landmark, Percent, Plus, Save, Sparkles } from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type { MortgageProfile, MortgageRateType } from '../../types/models';
import {
  computeMortgageSchedule,
  formatCurrency,
  formatCurrencyExact,
  generateId,
} from '../../utils/calculations';

interface MortgageModuleProps {
  onExportMortgage: () => void;
}

export const MortgageModule: React.FC<MortgageModuleProps> = ({ onExportMortgage }) => {
  const { dataset, saveMortgage } = useHomeData();
  const currency = dataset.config.currency;
  const activeMortgage = dataset.mortgages[0] || null;

  const [editing, setEditing] = useState(!activeMortgage);
  const [lender, setLender] = useState(activeMortgage?.lender || '');
  const [principal, setPrincipal] = useState(String(activeMortgage?.principal ?? 250000));
  const [rate, setRate] = useState(String(activeMortgage?.annualInterestRate ?? 3.0));
  const [years, setYears] = useState(String(activeMortgage?.durationYears ?? 25));
  const [startDate, setStartDate] = useState(
    activeMortgage?.startDate || new Date().toISOString().slice(0, 10)
  );
  const [monthlyPayment, setMonthlyPayment] = useState(
    activeMortgage?.monthlyPayment ? String(activeMortgage.monthlyPayment) : ''
  );
  const [rateType, setRateType] = useState<MortgageRateType>(activeMortgage?.rateType || 'Fisso');
  const [notes, setNotes] = useState(activeMortgage?.notes || '');
  const [saving, setSaving] = useState(false);

  const openEditForm = () => {
    if (activeMortgage) {
      setLender(activeMortgage.lender);
      setPrincipal(String(activeMortgage.principal));
      setRate(String(activeMortgage.annualInterestRate));
      setYears(String(activeMortgage.durationYears));
      setStartDate(activeMortgage.startDate);
      setMonthlyPayment(activeMortgage.monthlyPayment ? String(activeMortgage.monthlyPayment) : '');
      setRateType(activeMortgage.rateType);
      setNotes(activeMortgage.notes);
    }
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lender.trim()) return;
    setSaving(true);
    try {
      const profile: MortgageProfile = {
        id: activeMortgage?.id || generateId('mort'),
        lender: lender.trim(),
        principal: Math.max(0, Number(principal) || 0),
        annualInterestRate: Math.max(0, Number(rate) || 0),
        durationYears: Math.max(1, Number(years) || 25),
        startDate,
        monthlyPayment: Number(monthlyPayment) || 0,
        rateType,
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveMortgage(profile);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const computation = useMemo(
    () => (activeMortgage ? computeMortgageSchedule(activeMortgage) : null),
    [activeMortgage]
  );

  const interestSharePct =
    computation && computation.totalPayments > 0
      ? Math.round((computation.totalInterest / computation.totalPayments) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Mutuo e Piano di Ammortamento
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Monitora capitale erogato, tasso di interesse, rata mensile ed estinzione anno per anno.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportMortgage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Esporta per AI
          </button>
          {activeMortgage && !editing && (
            <button
              type="button"
              onClick={openEditForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Modifica Condizioni Mutuo
            </button>
          )}
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white border border-amber-200 p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-amber-700" />
              {activeMortgage ? 'Aggiorna Parametri Mutuo' : 'Configura Profilo Mutuo'}
            </h2>
            {activeMortgage && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Annulla
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Banca / Nome Prodotto Mutuo *
              </label>
              <input
                type="text"
                required
                value={lender}
                onChange={(e) => setLender(e.target.value)}
                placeholder="es. Intesa Sanpaolo — Mutuo Giovani Green"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Tipo Tasso
              </label>
              <select
                value={rateType}
                onChange={(e) => setRateType(e.target.value as MortgageRateType)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Fisso">Tasso Fisso</option>
                <option value="Variabile">Tasso Variabile</option>
                <option value="Misto">Tasso Misto / Cap</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Capitale Mutuato ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="500"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Tasso Annuo (TAN %)
              </label>
              <input
                type="number"
                min="0"
                max="20"
                step="0.01"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Durata (Anni)
              </label>
              <input
                type="number"
                min="1"
                max="40"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Data Decorrenza
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Rata Mensile Personalizzata (opzionale)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={monthlyPayment}
                onChange={(e) => setMonthlyPayment(e.target.value)}
                placeholder="Vuoto = calcolo automatico"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Note</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="TAEG, giorno di addebito, condizioni di estinzione parziale..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Salvataggio...' : 'Salva Mutuo'}
            </button>
          </div>
        </form>
      )}

      {!activeMortgage && !editing && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <Landmark className="w-8 h-8 text-stone-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-stone-800">Nessun mutuo configurato</p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Configura Mutuo
          </button>
        </div>
      )}

      {activeMortgage && computation && (
        <>
          <div className="rounded-3xl bg-stone-900 text-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                  <Percent className="w-3 h-3" />
                  Tasso {activeMortgage.rateType} · {activeMortgage.annualInterestRate}% TAN ·{' '}
                  {activeMortgage.durationYears} anni
                </span>
                <h2 className="text-xl font-semibold mt-2">{activeMortgage.lender}</h2>
                {activeMortgage.notes && (
                  <p className="text-xs text-stone-400 mt-1 max-w-2xl">{activeMortgage.notes}</p>
                )}
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs text-stone-400">Rata Mensile</div>
                <div className="text-3xl font-bold text-amber-300 tabular-nums">
                  {formatCurrencyExact(computation.monthlyPayment, currency)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/10">
              <div>
                <div className="text-[11px] text-stone-400">Capitale Iniziale</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5">
                  {formatCurrency(activeMortgage.principal, currency)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Debito Residuo Stimato</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5">
                  {formatCurrency(computation.remainingBalance, currency)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Interessi Totali sul Piano</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5 text-amber-200">
                  {formatCurrency(computation.totalInterest, currency)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Estinzione Prevista
                </div>
                <div className="text-lg font-semibold tabular-nums mt-0.5">
                  {computation.payoffDate}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-stone-300 tabular-nums">
                <span>Quota Capitale ({100 - interestSharePct}%)</span>
                <span>Quota Interessi ({interestSharePct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden flex">
                <div
                  className="bg-emerald-400 h-full"
                  style={{ width: `${100 - interestSharePct}%` }}
                />
                <div
                  className="bg-amber-400 h-full"
                  style={{ width: `${interestSharePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-stone-200/90 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Piano di Ammortamento Annuale (Alla Francese)
              </h3>
              <span className="text-xs text-stone-500 tabular-nums">
                {computation.yearlySchedule.length} anni
              </span>
            </div>
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-stone-50 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Anno</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Quota Capitale</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Quota Interessi</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Totale Annuo</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Debito Residuo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 tabular-nums">
                  {computation.yearlySchedule.map((row) => (
                    <tr key={row.year} className="hover:bg-stone-50/70">
                      <td className="py-2.5 px-4 font-semibold text-stone-900">
                        Anno {row.year}{' '}
                        <span className="font-normal text-stone-400">({row.calendarYear})</span>
                      </td>
                      <td className="py-2.5 px-4 text-right text-emerald-700 font-medium">
                        {formatCurrency(row.principalPaid, currency)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-amber-800">
                        {formatCurrency(row.interestPaid, currency)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-stone-700">
                        {formatCurrency(row.totalPaid, currency)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-stone-900">
                        {formatCurrency(row.endingBalance, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
