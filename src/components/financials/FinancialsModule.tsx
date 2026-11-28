import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Edit3,
  Plus,
  Receipt,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type {
  FinancialEntry,
  FinancialEntryType,
  PaymentStatus,
} from '../../types/models';
import {
  buildUnifiedLedger,
  formatCurrency,
  generateId,
  getFundingSourceOptions,
} from '../../utils/calculations';

interface FinancialsModuleProps {
  onExportFinancials: () => void;
}

type FinSubTab = 'ledger' | 'acquisition' | 'installments';

const ACQ_CATEGORIES = [
  'Prezzo di Acquisto',
  'Caparra / Anticipo',
  'Spese Notarili',
  'Provvigione Agenzia',
  'Imposte e Tasse',
  'Perizia / Istruttoria Banca',
  'Assicurazione',
  'Altro',
];

const GENERAL_CATEGORIES = [
  'Assicurazione',
  'Spese Condominiali',
  'Allacciamenti e Utenze',
  'Trasloco e Logistica',
  'Architetto / Professionisti',
  'Altro',
];

export const FinancialsModule: React.FC<FinancialsModuleProps> = ({ onExportFinancials }) => {
  const { dataset, saveFinancial, deleteFinancial } = useHomeData();
  const [subTab, setSubTab] = useState<FinSubTab>('ledger');
  const [search, setSearch] = useState('');
  const [filterFund, setFilterFund] = useState('ALL');
  const [filterModule, setFilterModule] = useState('ALL');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<FinancialEntryType>('Acquisto');
  const [category, setCategory] = useState('Spese Notarili');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [fundingSource, setFundingSource] = useState('Conto Condiviso');
  const [status, setStatus] = useState<PaymentStatus>('Pagato');
  const [isInstallment, setIsInstallment] = useState(false);
  const [instCount, setInstCount] = useState('12');
  const [instPaid, setInstPaid] = useState('0');
  const [instMonthly, setInstMonthly] = useState('');
  const [instStart, setInstStart] = useState('');
  const [instEnd, setInstEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const currency = dataset.config.currency;
  const fundingOptions = useMemo(() => getFundingSourceOptions(dataset.config), [dataset.config]);
  const unifiedLedger = useMemo(() => buildUnifiedLedger(dataset), [dataset]);

  const metrics = useMemo(() => {
    const acquisitionTotal = dataset.financials
      .filter((f) => f.type === 'Acquisto')
      .reduce((s, f) => s + f.amount, 0);
    const furnitureAndReno =
      dataset.furniture.reduce((s, f) => s + (f.actualCost || f.estimatedCost), 0) +
      dataset.renovations.reduce((s, r) => s + (r.actualCost || r.estimatedCost), 0);
    const installmentRows = unifiedLedger.filter((r) => r.isInstallment);
    const monthlyInstallments = installmentRows
      .filter((r) => r.installmentRemainingCount > 0)
      .reduce((s, r) => s + r.installmentMonthly, 0);
    const remainingInstallmentDebt = installmentRows.reduce(
      (s, r) => s + r.installmentRemainingAmount,
      0
    );

    const byFund = new Map<string, number>();
    for (const row of unifiedLedger) {
      const current = byFund.get(row.fundingSource) || 0;
      byFund.set(row.fundingSource, current + row.effectiveAmount);
    }
    const fundBreakdown = Array.from(byFund.entries())
      .map(([source, total]) => ({ source, total }))
      .sort((a, b) => b.total - a.total);

    return {
      acquisitionTotal,
      furnitureAndReno,
      installmentRows,
      monthlyInstallments,
      remainingInstallmentDebt,
      fundBreakdown,
    };
  }, [dataset, unifiedLedger]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedLedger.filter((row) => {
      if (filterFund !== 'ALL' && row.fundingSource !== filterFund) return false;
      if (filterModule !== 'ALL' && row.sourceModule !== filterModule) return false;
      if (
        q &&
        !row.title.toLowerCase().includes(q) &&
        !row.zoneName.toLowerCase().includes(q) &&
        !row.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [unifiedLedger, filterFund, filterModule, search]);

  const acquisitionEntries = useMemo(
    () => dataset.financials.filter((f) => f.type === 'Acquisto'),
    [dataset.financials]
  );

  const resetForm = (defaultType: FinancialEntryType = 'Acquisto') => {
    setEditingId(null);
    setEntryType(defaultType);
    setCategory(defaultType === 'Acquisto' ? 'Spese Notarili' : 'Assicurazione');
    setTitle('');
    setAmount('');
    setDate(new Date().toISOString().slice(0, 10));
    setFundingSource('Conto Condiviso');
    setStatus('Pagato');
    setIsInstallment(false);
    setInstCount('12');
    setInstPaid('0');
    setInstMonthly('');
    setInstStart('');
    setInstEnd('');
    setNotes('');
  };

  const openEdit = (entry: FinancialEntry) => {
    setEditingId(entry.id);
    setEntryType(entry.type);
    setCategory(entry.category);
    setTitle(entry.title);
    setAmount(String(entry.amount));
    setDate(entry.date);
    setFundingSource(entry.fundingSource);
    setStatus(entry.status);
    setIsInstallment(entry.isInstallment);
    setInstCount(String(entry.installmentCount || 12));
    setInstPaid(String(entry.installmentPaidCount || 0));
    setInstMonthly(String(entry.installmentMonthly || ''));
    setInstStart(entry.installmentStartDate);
    setInstEnd(entry.installmentEndDate);
    setNotes(entry.notes);
    setShowForm(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const amt = Number(amount) || 0;
      const count = isInstallment ? Math.max(1, Number(instCount) || 12) : 0;
      const monthly = isInstallment
        ? Number(instMonthly) || (count > 0 ? Number((amt / count).toFixed(2)) : 0)
        : 0;

      const entry: FinancialEntry = {
        id: editingId || generateId('fin'),
        type: entryType,
        category,
        title: title.trim(),
        amount: amt,
        date,
        fundingSource,
        isInstallment,
        installmentCount: count,
        installmentMonthly: monthly,
        installmentPaidCount: isInstallment ? Math.min(count, Number(instPaid) || 0) : 0,
        installmentStartDate: isInstallment ? instStart : '',
        installmentEndDate: isInstallment ? instEnd : '',
        status,
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveFinancial(entry);
      resetForm(entryType);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const totalFundsAll = metrics.fundBreakdown.reduce((s, x) => s + x.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Finanze, Acquisto e Rateizzazioni
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Registro spese unificato tra stanze, costi di rogito e acquisto, ripartizione per
            fonte di finanziamento e monitoraggio rate mensili.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportFinancials}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Esporta per AI
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm(subTab === 'acquisition' ? 'Acquisto' : 'Spesa Generale');
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuova Spesa
          </button>
        </div>
      </div>

      {/* Schede KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
          <div className="text-xs text-stone-500">Acquisto Immobile</div>
          <div className="text-xl sm:text-2xl font-bold text-stone-900 tabular-nums mt-1">
            {formatCurrency(metrics.acquisitionTotal, currency)}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">
            {acquisitionEntries.length} voci di rogito e chiusura
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
          <div className="text-xs text-stone-500">Arredo e Lavori</div>
          <div className="text-xl sm:text-2xl font-bold text-stone-900 tabular-nums mt-1">
            {formatCurrency(metrics.furnitureAndReno, currency)}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">
            Aggregati dalla Planimetria
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
          <div className="text-xs text-stone-500">Rate Mensili Attive</div>
          <div className="text-xl sm:text-2xl font-bold text-amber-800 tabular-nums mt-1">
            {formatCurrency(metrics.monthlyInstallments, currency)}/mese
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">
            {metrics.installmentRows.length}{' '}
            {metrics.installmentRows.length === 1 ? 'piano attivo' : 'piani attivi'}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
          <div className="text-xs text-stone-500">Residuo Rate da Pagare</div>
          <div className="text-xl sm:text-2xl font-bold text-stone-900 tabular-nums mt-1">
            {formatCurrency(metrics.remainingInstallmentDebt, currency)}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">Su tutti i piani aperti</div>
        </div>
      </div>

      {/* Ripartizione per Fonte di Finanziamento */}
      <div className="rounded-2xl bg-white border border-stone-200/90 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-amber-700" />
            Ripartizione per Fonte di Finanziamento (Tutti i Moduli)
          </h2>
          <span className="text-xs font-semibold text-stone-700 tabular-nums">
            Totale Tracciato: {formatCurrency(totalFundsAll, currency)}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {metrics.fundBreakdown.map((item) => {
            const pct = totalFundsAll > 0 ? Math.round((item.total / totalFundsAll) * 100) : 0;
            return (
              <div
                key={item.source}
                className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3"
              >
                <div className="text-xs font-medium text-stone-600 truncate">{item.source}</div>
                <div className="text-base font-bold text-stone-900 tabular-nums mt-1">
                  {formatCurrency(item.total, currency)}
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-stone-800"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
                <div className="text-[10px] text-stone-500 tabular-nums mt-1">Quota {pct}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Nuova / Modifica Voce Finanziaria */}
      {showForm && (
        <form
          onSubmit={handleSaveEntry}
          className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              {editingId ? 'Modifica Voce Finanziaria' : 'Nuova Spesa di Acquisto o Casa'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              Annulla
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Tipo</label>
              <select
                value={entryType}
                onChange={(e) => {
                  const t = e.target.value as FinancialEntryType;
                  setEntryType(t);
                  setCategory(t === 'Acquisto' ? ACQ_CATEGORIES[0] : GENERAL_CATEGORIES[0]);
                }}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Acquisto">Acquisto</option>
                <option value="Spesa Generale">Spesa Generale</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {(entryType === 'Acquisto' ? ACQ_CATEGORIES : GENERAL_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Stato</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Pagato">Pagato</option>
                <option value="In Sospeso">In Sospeso</option>
                <option value="Programmato">Programmato</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Descrizione / Titolo *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="es. Onorario Notaio Rogito, Polizza Casa Annuale"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Importo ({currency}) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Fonte di Finanziamento
              </label>
              <select
                value={fundingSource}
                onChange={(e) => setFundingSource(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {fundingOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInstallment}
                  onChange={(e) => setIsInstallment(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Pagamento a rate
              </label>
            </div>
          </div>

          {isInstallment && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl bg-white border border-stone-200 p-3">
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                  N° Rate
                </label>
                <input
                  type="number"
                  min="1"
                  value={instCount}
                  onChange={(e) => setInstCount(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                  Rate Pagate
                </label>
                <input
                  type="number"
                  min="0"
                  value={instPaid}
                  onChange={(e) => setInstPaid(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                  Rata Mensile ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={instMonthly}
                  onChange={(e) => setInstMonthly(e.target.value)}
                  placeholder="Auto"
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                  Inizio
                </label>
                <input
                  type="date"
                  value={instStart}
                  onChange={(e) => setInstStart(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">Fine</label>
                <input
                  type="date"
                  value={instEnd}
                  onChange={(e) => setInstEnd(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-stone-700 mb-1">Note</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Riferimento fattura, detrazione fiscale..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Salvataggio...' : 'Salva Voce Finanziaria'}
            </button>
          </div>
        </form>
      )}

      {/* Sotto-schede */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-stone-200/70 p-1 gap-1">
          {[
            { id: 'ledger' as FinSubTab, label: `Registro Generale (${unifiedLedger.length})` },
            { id: 'acquisition' as FinSubTab, label: `Acquisto (${acquisitionEntries.length})` },
            {
              id: 'installments' as FinSubTab,
              label: `Rateizzazioni (${metrics.installmentRows.length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'ledger' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtra spese..."
                className="rounded-xl border border-stone-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
              />
            </div>
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">Tutti i Moduli</option>
              <option value="Arredo">Arredo</option>
              <option value="Ristrutturazione">Ristrutturazione</option>
              <option value="Acquisto">Acquisto</option>
              <option value="Spesa Generale">Spesa Generale</option>
            </select>
            <select
              value={filterFund}
              onChange={(e) => setFilterFund(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">Tutte le Fonti</option>
              {fundingOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* SCHEDA A: REGISTRO UNIFICATO */}
      {subTab === 'ledger' && (
        <div className="rounded-2xl bg-white border border-stone-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="py-3 px-4 font-semibold">Voce / Spesa</th>
                  <th className="py-3 px-4 font-semibold">Origine e Stanza</th>
                  <th className="py-3 px-4 font-semibold">Fonte</th>
                  <th className="py-3 px-4 font-semibold">Stato</th>
                  <th className="py-3 px-4 font-semibold text-right">Importo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredLedger.map((row) => (
                  <tr key={`${row.sourceModule}-${row.id}`} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-stone-900">{row.title}</div>
                      <div className="text-[11px] text-stone-500">
                        {row.category} {row.date ? `· ${row.date}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                        {row.sourceModule}
                      </span>
                      <div className="text-[11px] text-stone-500 mt-0.5">{row.zoneName}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-stone-700">{row.fundingSource}</td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-700">
                        {row.status}
                      </span>
                      {row.isInstallment && (
                        <div className="text-[10px] text-amber-800 font-medium mt-0.5 tabular-nums">
                          {formatCurrency(row.installmentMonthly, currency)}/mese (
                          {row.installmentPaidCount}/{row.installmentCount})
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-semibold text-stone-900">
                        {formatCurrency(row.effectiveAmount, currency)}
                      </div>
                      {row.actualAmount === 0 && row.estimatedAmount > 0 && (
                        <div className="text-[10px] text-stone-400">stimato</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SCHEDA B: COSTI ACQUISTO IMMOBILE */}
      {subTab === 'acquisition' && (
        <div className="space-y-3">
          {acquisitionEntries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl bg-white border border-stone-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-stone-900">{entry.title}</h3>
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      {entry.category}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 mt-0.5">
                    {entry.date} · Pagato tramite{' '}
                    <strong className="text-stone-700">{entry.fundingSource}</strong> ·{' '}
                    {entry.status}
                  </div>
                  {entry.notes && <p className="text-xs text-stone-600 mt-1">{entry.notes}</p>}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="text-base font-bold text-stone-900 tabular-nums">
                  {formatCurrency(entry.amount, currency)}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Eliminare "${entry.title}"?`)) {
                        void deleteFinancial(entry.id);
                      }
                    }}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SCHEDA C: MONITORAGGIO RATEIZZAZIONI */}
      {subTab === 'installments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {metrics.installmentRows.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
              <CreditCard className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-stone-700">Nessun piano a rate attivo</p>
              <p className="text-xs text-stone-500 mt-1">
                Contrassegna un arredo o una spesa come pagata a rate per monitorare qui le
                scadenze mensili.
              </p>
            </div>
          ) : (
            metrics.installmentRows.map((row) => {
              const pct =
                row.installmentCount > 0
                  ? Math.round((row.installmentPaidCount / row.installmentCount) * 100)
                  : 0;
              return (
                <div
                  key={row.id}
                  className="rounded-2xl bg-white border border-stone-200/90 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                        {row.zoneName} · {row.fundingSource}
                      </span>
                      <h3 className="text-sm font-semibold text-stone-900 mt-0.5">{row.title}</h3>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div className="text-base font-bold text-stone-900">
                        {formatCurrency(row.installmentMonthly, currency)}/mese
                      </div>
                      <div className="text-[11px] text-stone-500">
                        Totale {formatCurrency(row.effectiveAmount, currency)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-stone-600">
                        Pagate {row.installmentPaidCount} di {row.installmentCount} rate
                      </span>
                      <span className="font-semibold text-stone-900">
                        Residuo {formatCurrency(row.installmentRemainingAmount, currency)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
                    <span>Inizio: {row.installmentStartDate || '—'}</span>
                    <span>Fine: {row.installmentEndDate || '—'}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
