import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Edit3,
  Landmark,
  PiggyBank,
  Plus,
  Receipt,
  Save,
  Search,
  Sofa,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type {
  FinancialEntry,
  FinancialEntryType,
  FurnitureItem,
  PaymentStatus,
  PurchaseStatus,
} from '../../types/models';
import {
  buildUnifiedLedger,
  formatCurrency,
  generateId,
  getFundingSourceOptions,
} from '../../utils/calculations';
import { FinancialCharts } from './FinancialCharts';

interface FinancialsModuleProps {
  onExportFinancials: () => void;
}

type FinSubTab = 'furniture' | 'acquisition' | 'ledger' | 'installments';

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

const PURCHASE_BADGE: Record<PurchaseStatus, string> = {
  Pianificato: 'bg-stone-100 text-stone-700 border-stone-200',
  Ordinato: 'bg-amber-50 text-amber-800 border-amber-200',
  'Consegnato/Installato': 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const FinancialsModule: React.FC<FinancialsModuleProps> = ({ onExportFinancials }) => {
  const {
    dataset,
    saveFinancial,
    deleteFinancial,
    saveFurniture,
    deleteFurniture,
  } = useHomeData();

  const [subTab, setSubTab] = useState<FinSubTab>('furniture');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [filterFund, setFilterFund] = useState('ALL');
  const [filterModule, setFilterModule] = useState('ALL');

  // Form Spesa Finanziaria / Acquisto
  const [showFinForm, setShowFinForm] = useState(false);
  const [editingFinId, setEditingFinId] = useState<string | null>(null);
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
  const [savingFin, setSavingFin] = useState(false);

  // Form Rapido Arredamento (direttamente da Finanze, con selezione Stanza!)
  const [showFurnForm, setShowFurnForm] = useState(false);
  const [editingFurnId, setEditingFurnId] = useState<string | null>(null);
  const [furnZoneId, setFurnZoneId] = useState(dataset.zones[0]?.id || '');
  const [furnName, setFurnName] = useState('');
  const [furnCat, setFurnCat] = useState('Arredo');
  const [furnStatus, setFurnStatus] = useState<PurchaseStatus>('Pianificato');
  const [furnEst, setFurnEst] = useState('');
  const [furnAct, setFurnAct] = useState('');
  const [furnFunding, setFurnFunding] = useState('Conto Condiviso');
  const [furnVendor, setFurnVendor] = useState('');
  const [furnNotes, setFurnNotes] = useState('');
  const [furnInstallment, setFurnInstallment] = useState(false);
  const [furnInstCount, setFurnInstCount] = useState('12');
  const [furnInstPaid, setFurnInstPaid] = useState('0');
  const [furnInstMonthly, setFurnInstMonthly] = useState('');
  const [savingFurn, setSavingFurn] = useState(false);

  const currency = dataset.config.currency;
  const fundingOptions = useMemo(() => getFundingSourceOptions(dataset.config), [dataset.config]);
  const unifiedLedger = useMemo(() => buildUnifiedLedger(dataset), [dataset]);
  const zoneMap = useMemo(() => new Map(dataset.zones.map((z) => [z.id, z])), [dataset.zones]);

  // Calcolo cristallino dei 3 pilastri richiesti: Mutuo, Esborso Diretto Acquisto, Arredamento
  const pillars = useMemo(() => {
    const mortgageQuota = dataset.financials
      .filter((f) => f.type === 'Acquisto' && f.fundingSource === 'Mutuo / Finanziamento')
      .reduce((s, f) => s + f.amount, 0);

    const directAcquisitionEntries = dataset.financials.filter(
      (f) => f.type === 'Acquisto' && f.fundingSource !== 'Mutuo / Finanziamento'
    );
    const downPayment = directAcquisitionEntries
      .filter((f) => f.category === 'Caparra / Anticipo')
      .reduce((s, f) => s + f.amount, 0);
    const accessoryCosts = directAcquisitionEntries
      .filter((f) => f.category !== 'Caparra / Anticipo')
      .reduce((s, f) => s + f.amount, 0);
    const directAcquisitionTotal = downPayment + accessoryCosts;

    const furnitureEstimated = dataset.furniture.reduce((s, f) => s + f.estimatedCost, 0);
    const furnitureActual = dataset.furniture.reduce((s, f) => s + f.actualCost, 0);
    const furnitureEffective = dataset.furniture.reduce(
      (s, f) => s + (f.actualCost > 0 ? f.actualCost : f.estimatedCost),
      0
    );

    const installmentRows = unifiedLedger.filter((r) => r.isInstallment);
    const monthlyInstallments = installmentRows
      .filter((r) => r.installmentRemainingCount > 0)
      .reduce((s, r) => s + r.installmentMonthly, 0);
    const remainingInstallmentDebt = installmentRows.reduce(
      (s, r) => s + r.installmentRemainingAmount,
      0
    );

    return {
      mortgageQuota,
      downPayment,
      accessoryCosts,
      directAcquisitionTotal,
      furnitureEstimated,
      furnitureActual,
      furnitureEffective,
      installmentRows,
      monthlyInstallments,
      remainingInstallmentDebt,
    };
  }, [dataset, unifiedLedger]);

  // Arredamento filtrato per stanza
  const filteredFurniture = useMemo(() => {
    return dataset.furniture.filter((item) => {
      if (selectedRoomFilter !== 'ALL' && item.zoneId !== selectedRoomFilter) return false;
      return true;
    });
  }, [dataset.furniture, selectedRoomFilter]);

  const filteredFurnitureTotals = useMemo(() => {
    const est = filteredFurniture.reduce((s, f) => s + f.estimatedCost, 0);
    const act = filteredFurniture.reduce((s, f) => s + f.actualCost, 0);
    const eff = filteredFurniture.reduce(
      (s, f) => s + (f.actualCost > 0 ? f.actualCost : f.estimatedCost),
      0
    );
    return { est, act, eff, count: filteredFurniture.length };
  }, [filteredFurniture]);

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

  // Handlers Spesa Finanziaria
  const resetFinForm = (defaultType: FinancialEntryType = 'Acquisto') => {
    setEditingFinId(null);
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

  const openEditFin = (entry: FinancialEntry) => {
    setEditingFinId(entry.id);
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
    setShowFurnForm(false);
    setShowFinForm(true);
  };

  const handleSaveFinEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSavingFin(true);
    try {
      const amt = Number(amount) || 0;
      const count = isInstallment ? Math.max(1, Number(instCount) || 12) : 0;
      const monthly = isInstallment
        ? Number(instMonthly) || (count > 0 ? Number((amt / count).toFixed(2)) : 0)
        : 0;

      const entry: FinancialEntry = {
        id: editingFinId || generateId('fin'),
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
      resetFinForm(entryType);
      setShowFinForm(false);
    } finally {
      setSavingFin(false);
    }
  };

  // Handlers Arredamento da Finanze
  const resetFurnForm = () => {
    setEditingFurnId(null);
    setFurnZoneId(
      selectedRoomFilter !== 'ALL' ? selectedRoomFilter : dataset.zones[0]?.id || ''
    );
    setFurnName('');
    setFurnCat('Arredo');
    setFurnStatus('Pianificato');
    setFurnEst('');
    setFurnAct('');
    setFurnFunding('Conto Condiviso');
    setFurnVendor('');
    setFurnNotes('');
    setFurnInstallment(false);
    setFurnInstCount('12');
    setFurnInstPaid('0');
    setFurnInstMonthly('');
  };

  const openEditFurn = (item: FurnitureItem) => {
    setEditingFurnId(item.id);
    setFurnZoneId(item.zoneId);
    setFurnName(item.name);
    setFurnCat(item.category);
    setFurnStatus(item.status);
    setFurnEst(String(item.estimatedCost || ''));
    setFurnAct(String(item.actualCost || ''));
    setFurnFunding(item.fundingSource);
    setFurnVendor(item.vendor);
    setFurnNotes(item.notes);
    setFurnInstallment(item.isInstallment);
    setFurnInstCount(String(item.installmentCount || 12));
    setFurnInstPaid(String(item.installmentPaidCount || 0));
    setFurnInstMonthly(String(item.installmentMonthly || ''));
    setShowFinForm(false);
    setShowFurnForm(true);
  };

  const handleSaveFurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!furnName.trim() || !furnZoneId) return;
    setSavingFurn(true);
    try {
      const est = Number(furnEst) || 0;
      const act = Number(furnAct) || 0;
      const count = furnInstallment ? Math.max(1, Number(furnInstCount) || 12) : 0;
      const total = furnInstallment ? act || est : 0;
      const monthly = furnInstallment
        ? Number(furnInstMonthly) || (count > 0 ? Number((total / count).toFixed(2)) : 0)
        : 0;

      const item: FurnitureItem = {
        id: editingFurnId || generateId('furn'),
        zoneId: furnZoneId,
        name: furnName.trim(),
        category: furnCat.trim() || 'Arredo',
        status: furnStatus,
        estimatedCost: est,
        actualCost: act,
        fundingSource: furnFunding,
        isInstallment: furnInstallment,
        installmentTotal: total,
        installmentCount: count,
        installmentMonthly: monthly,
        installmentPaidCount: furnInstallment ? Math.min(count, Number(furnInstPaid) || 0) : 0,
        installmentStartDate: '',
        installmentEndDate: '',
        vendor: furnVendor.trim(),
        productUrl: '',
        notes: furnNotes.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveFurniture(item);
      resetFurnForm();
      setShowFurnForm(false);
    } finally {
      setSavingFurn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intestazione */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Finanze, Acquisto e Arredamento
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Quadro immediato tra quota finanziata con mutuo, esborso diretto dai risparmi e budget
            arredamento stanza per stanza.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportFinancials}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Esporta AI
          </button>
          <button
            type="button"
            onClick={() => {
              resetFurnForm();
              setShowFinForm(false);
              setShowFurnForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
          >
            <Sofa className="w-3.5 h-3.5" />
            + Aggiungi Arredo
          </button>
          <button
            type="button"
            onClick={() => {
              resetFinForm(subTab === 'acquisition' ? 'Acquisto' : 'Spesa Generale');
              setShowFurnForm(false);
              setShowFinForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            + Spesa Acquisto / Casa
          </button>
        </div>
      </div>

      {/* I 3 PILASTRI PRINCIPALI DI SPESA (+ Rate Mensili) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pilastro 1: Mutuo */}
        <div className="rounded-2xl bg-stone-900 text-white p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              1. Finanziato con Mutuo
            </span>
            <Landmark className="w-4 h-4 text-amber-300" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold tabular-nums">
              {formatCurrency(pillars.mortgageQuota, currency)}
            </div>
            <p className="text-xs text-stone-400 mt-1">
              Quota del prezzo immobile coperta dalla banca (non pesa sulla liquidità immediata).
            </p>
          </div>
        </div>

        {/* Pilastro 2: Esborso Diretto Acquisto (Anticipo + Spese Accessorie sommati insieme!) */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/70 border border-amber-200/90 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-900">
              2. Esborso Diretto Acquisto (Risparmi)
            </span>
            <PiggyBank className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
              {formatCurrency(pillars.directAcquisitionTotal, currency)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-950/80 tabular-nums">
              <span>
                Anticipo: <strong>{formatCurrency(pillars.downPayment, currency)}</strong>
              </span>
              <span>+</span>
              <span>
                Spese accessorie:{' '}
                <strong>{formatCurrency(pillars.accessoryCosts, currency)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Pilastro 3: Arredamento */}
        <div className="rounded-2xl bg-gradient-to-br from-sky-50/80 to-white border border-sky-200/90 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-900">
              3. Spese Arredamento
            </span>
            <Sofa className="w-4 h-4 text-sky-700" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
              {formatCurrency(pillars.furnitureEffective, currency)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums">
              <span>
                Effettivo: <strong className="text-sky-900">{formatCurrency(pillars.furnitureActual, currency)}</strong>
              </span>
              <span>•</span>
              <span>
                Stimato: <strong>{formatCurrency(pillars.furnitureEstimated, currency)}</strong>
              </span>
              <span>({dataset.furniture.length} voci)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Rapido Aggiungi / Modifica Arredo (con scelta Stanza) */}
      {showFurnForm && (
        <form
          onSubmit={handleSaveFurn}
          className="rounded-2xl border border-sky-200 bg-sky-50/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
              <Sofa className="w-4 h-4 text-sky-700" />
              {editingFurnId ? 'Modifica Spesa Arredamento' : 'Nuova Spesa di Arredamento'}
            </h3>
            <button
              type="button"
              onClick={() => setShowFurnForm(false)}
              className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              Annulla
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Stanza / Zona *
              </label>
              <select
                required
                value={furnZoneId}
                onChange={(e) => setFurnZoneId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {dataset.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Nome Mobile / Elettrodomestico *
              </label>
              <input
                type="text"
                required
                value={furnName}
                onChange={(e) => setFurnName(e.target.value)}
                placeholder="es. Cucina con Isola, Divano Soggiorno, Letto Matrimoniale"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Stato</label>
              <select
                value={furnStatus}
                onChange={(e) => setFurnStatus(e.target.value as PurchaseStatus)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Pianificato">Pianificato</option>
                <option value="Ordinato">Ordinato</option>
                <option value="Consegnato/Installato">Consegnato/Installato</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Costo Stimato ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={furnEst}
                onChange={(e) => setFurnEst(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Costo Effettivo ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={furnAct}
                onChange={(e) => setFurnAct(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Fonte di Finanziamento
              </label>
              <select
                value={furnFunding}
                onChange={(e) => setFurnFunding(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {fundingOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Negozio / Fornitore
              </label>
              <input
                type="text"
                value={furnVendor}
                onChange={(e) => setFurnVendor(e.target.value)}
                placeholder="IKEA, Mondo Convenienza, Veneta Cucine..."
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={furnInstallment}
                  onChange={(e) => setFurnInstallment(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Pagamento a rate
              </label>
            </div>
          </div>

          {furnInstallment && (
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-white border border-stone-200 p-3">
              <div>
                <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                  N° Rate
                </label>
                <input
                  type="number"
                  min="1"
                  value={furnInstCount}
                  onChange={(e) => setFurnInstCount(e.target.value)}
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
                  value={furnInstPaid}
                  onChange={(e) => setFurnInstPaid(e.target.value)}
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
                  value={furnInstMonthly}
                  onChange={(e) => setFurnInstMonthly(e.target.value)}
                  placeholder="Auto"
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-stone-700 mb-1">Note</label>
            <input
              type="text"
              value={furnNotes}
              onChange={(e) => setFurnNotes(e.target.value)}
              placeholder="Finiture, misure, consegna..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingFurn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingFurn ? 'Salvataggio...' : 'Salva Arredo su Sheets'}
            </button>
          </div>
        </form>
      )}

      {/* Form Nuova / Modifica Voce Acquisto o Spesa Generale */}
      {showFinForm && (
        <form
          onSubmit={handleSaveFinEntry}
          className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              {editingFinId ? 'Modifica Voce Finanziaria' : 'Nuova Spesa di Acquisto o Casa'}
            </h3>
            <button
              type="button"
              onClick={() => setShowFinForm(false)}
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
              disabled={savingFin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingFin ? 'Salvataggio...' : 'Salva Voce Finanziaria'}
            </button>
          </div>
        </form>
      )}

      {/* DASHBOARD GRAFICI INTERATTIVI */}
      <FinancialCharts
        dataset={dataset}
        selectedRoomFilter={selectedRoomFilter}
        onSelectRoomFilter={(zId) => {
          setSelectedRoomFilter(zId);
          setSubTab('furniture');
        }}
      />

      {/* Sotto-schede Dettaglio */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200/80">
        <div className="inline-flex flex-wrap rounded-xl bg-stone-200/70 p-1 gap-1">
          {[
            { id: 'furniture' as FinSubTab, label: `Arredamento (${dataset.furniture.length})` },
            { id: 'acquisition' as FinSubTab, label: `Acquisto e Rogito (${acquisitionEntries.length})` },
            { id: 'ledger' as FinSubTab, label: `Registro Completo (${unifiedLedger.length})` },
            {
              id: 'installments' as FinSubTab,
              label: `Rateizzazioni (${pillars.installmentRows.length})`,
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

      {/* SCHEDA 1: SEZIONE DEDICATA ARREDAMENTO CON FILTRO PER STANZA */}
      {subTab === 'furniture' && (
        <div className="space-y-4">
          {/* Pillole filtro stanza */}
          <div className="rounded-2xl bg-white border border-stone-200/90 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Filtra Arredamento per Stanza
              </span>
              <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                <span className="text-stone-500">
                  Voci: <strong className="text-stone-900">{filteredFurnitureTotals.count}</strong>
                </span>
                <span className="text-stone-500">
                  Stimato:{' '}
                  <strong className="text-stone-900">
                    {formatCurrency(filteredFurnitureTotals.est, currency)}
                  </strong>
                </span>
                <span className="text-stone-500">
                  Effettivo:{' '}
                  <strong className="text-sky-800">
                    {formatCurrency(filteredFurnitureTotals.act, currency)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedRoomFilter('ALL')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedRoomFilter === 'ALL'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Tutte le stanze ({dataset.furniture.length})
              </button>
              {dataset.zones.map((z) => {
                const count = dataset.furniture.filter((f) => f.zoneId === z.id).length;
                const active = selectedRoomFilter === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedRoomFilter(z.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-sky-800 text-white'
                        : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: active ? '#FFFFFF' : z.color }}
                    />
                    {z.name}
                    {count > 0 && <span className="opacity-75">({count})</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredFurniture.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-2">
              <Sofa className="w-8 h-8 text-stone-300 mx-auto" />
              <p className="text-sm font-semibold text-stone-800">
                {selectedRoomFilter === 'ALL'
                  ? 'Nessuna spesa di arredamento ancora registrata'
                  : `Nessun arredo registrato in "${zoneMap.get(selectedRoomFilter)?.name || 'questa stanza'}"`}
              </p>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Aggiungi i mobili e gli elettrodomestici previsti o acquistati per vedere il totale
                arredamento e confrontare le spese stanza per stanza nei grafici qui sopra.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetFurnForm();
                  setShowFinForm(false);
                  setShowFurnForm(true);
                }}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Aggiungi Primo Arredo
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFurniture.map((item) => {
                const room = zoneMap.get(item.zoneId);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-stone-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-800"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: room?.color || '#57534E' }}
                          />
                          {room?.name || 'Stanza'}
                        </span>
                        <h4 className="text-sm font-semibold text-stone-900">{item.name}</h4>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PURCHASE_BADGE[item.status]}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="text-xs text-stone-500 flex flex-wrap gap-x-2">
                        {item.vendor && <span>{item.vendor} •</span>}
                        <span>
                          Fondo: <strong className="text-stone-700">{item.fundingSource}</strong>
                        </span>
                        {item.isInstallment && (
                          <span className="text-amber-800 font-medium tabular-nums">
                            • {formatCurrency(item.installmentMonthly, currency)}/mese (
                            {item.installmentPaidCount}/{item.installmentCount})
                          </span>
                        )}
                      </div>
                      {item.notes && <p className="text-xs text-stone-600">{item.notes}</p>}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-bold text-stone-900">
                          {item.actualCost > 0
                            ? formatCurrency(item.actualCost, currency)
                            : formatCurrency(item.estimatedCost, currency)}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          {item.actualCost > 0
                            ? `stima ${formatCurrency(item.estimatedCost, currency)}`
                            : 'stimato'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditFurn(item)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Eliminare "${item.name}"?`)) {
                              void deleteFurniture(item.id);
                            }
                          }}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SCHEDA 2: COSTI ACQUISTO E ROGITO */}
      {subTab === 'acquisition' && (
        <div className="space-y-3">
          {acquisitionEntries.map((entry) => {
            const isMortgage = entry.fundingSource === 'Mutuo / Finanziamento';
            return (
              <div
                key={entry.id}
                className="rounded-2xl bg-white border border-stone-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isMortgage
                        ? 'bg-stone-900 text-amber-300'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {isMortgage ? <Landmark className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-stone-900">{entry.title}</h3>
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        {entry.category}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isMortgage
                            ? 'bg-stone-900 text-white'
                            : 'bg-orange-100 text-orange-900'
                        }`}
                      >
                        {isMortgage ? 'Coperto da Mutuo' : 'Esborso Diretto'}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      {entry.date} · Fonte:{' '}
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
                      onClick={() => openEditFin(entry)}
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
            );
          })}
        </div>
      )}

      {/* SCHEDA 3: REGISTRO UNIFICATO COMPLETO */}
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

      {/* SCHEDA 4: MONITORAGGIO RATEIZZAZIONI */}
      {subTab === 'installments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
              <div className="text-xs text-stone-500">Impegno Rate Mensili Attive</div>
              <div className="text-xl font-bold text-amber-800 tabular-nums mt-1">
                {formatCurrency(pillars.monthlyInstallments, currency)}/mese
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
              <div className="text-xs text-stone-500">Residuo Totale Rate da Pagare</div>
              <div className="text-xl font-bold text-stone-900 tabular-nums mt-1">
                {formatCurrency(pillars.remainingInstallmentDebt, currency)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pillars.installmentRows.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                <CreditCard className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-stone-700">Nessun piano a rate attivo</p>
                <p className="text-xs text-stone-500 mt-1">
                  Contrassegna un arredo o una spesa come pagata a rate per monitorare qui le
                  scadenze mensili.
                </p>
              </div>
            ) : (
              pillars.installmentRows.map((row) => {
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
        </div>
      )}
    </div>
  );
};
