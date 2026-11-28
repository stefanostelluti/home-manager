import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CreditCard,
  Edit3,
  ExternalLink,
  Hammer,
  MessageSquareText,
  Pencil,
  Plus,
  Save,
  Send,
  Sofa,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type {
  FurnitureItem,
  PurchaseStatus,
  RenovationLog,
  RenovationStatus,
  Zone,
} from '../../types/models';
import {
  computeZoneEnergy,
  formatCurrency,
  generateId,
  getFundingSourceOptions,
  summarizeZoneTotals,
} from '../../utils/calculations';
import { SimpleMarkdown } from '../../utils/markdown';

interface RoomDetailsDrawerProps {
  zone: Zone | null;
  onClose: () => void;
  onEditZone: (zone: Zone) => void;
  onExportZone: (zoneId: string) => void;
}

type DrawerTab = 'furniture' | 'renovations' | 'energy' | 'comments';

const NOTE_TAGS = [
  'Design',
  'Decisione',
  'Preventivo',
  'Illuminazione',
  'Fornitore',
  'Manutenzione',
  'Da fare',
];

const STATUS_BADGE: Record<PurchaseStatus, string> = {
  Pianificato:
    'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700',
  Ordinato:
    'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  'Consegnato/Installato':
    'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
};

const RENOVATION_BADGE: Record<RenovationStatus, string> = {
  Pianificato:
    'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700',
  'In Corso':
    'bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
  Completato:
    'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
};

const INPUT_CLASS =
  'w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-xs text-stone-900 dark:text-stone-100 focus:border-amber-700 dark:focus:border-amber-500 focus:outline-none';

export const RoomDetailsDrawer: React.FC<RoomDetailsDrawerProps> = ({
  zone,
  onClose,
  onEditZone,
  onExportZone,
}) => {
  const {
    user,
    dataset,
    saveFurniture,
    deleteFurniture,
    saveRenovation,
    deleteRenovation,
    addComment,
    deleteComment,
  } = useHomeData();

  const [activeTab, setActiveTab] = useState<DrawerTab>('furniture');

  const [showFurnForm, setShowFurnForm] = useState(false);
  const [editingFurnId, setEditingFurnId] = useState<string | null>(null);
  const [furnName, setFurnName] = useState('');
  const [furnCat, setFurnCat] = useState('Arredo');
  const [furnStatus, setFurnStatus] = useState<PurchaseStatus>('Pianificato');
  const [furnEst, setFurnEst] = useState('');
  const [furnAct, setFurnAct] = useState('');
  const [furnFunding, setFurnFunding] = useState('Conto Condiviso');
  const [furnVendor, setFurnVendor] = useState('');
  const [furnUrl, setFurnUrl] = useState('');
  const [furnNotes, setFurnNotes] = useState('');
  const [furnInstallment, setFurnInstallment] = useState(false);
  const [instCount, setInstCount] = useState('12');
  const [instPaid, setInstPaid] = useState('0');
  const [instMonthly, setInstMonthly] = useState('');
  const [instStart, setInstStart] = useState('');
  const [instEnd, setInstEnd] = useState('');
  const [savingFurn, setSavingFurn] = useState(false);

  const [showRenForm, setShowRenForm] = useState(false);
  const [editingRenId, setEditingRenId] = useState<string | null>(null);
  const [renTitle, setRenTitle] = useState('');
  const [renStatus, setRenStatus] = useState<RenovationStatus>('Pianificato');
  const [renTarget, setRenTarget] = useState('');
  const [renCompleted, setRenCompleted] = useState('');
  const [renEst, setRenEst] = useState('');
  const [renAct, setRenAct] = useState('');
  const [renContractor, setRenContractor] = useState('');
  const [renContact, setRenContact] = useState('');
  const [renFunding, setRenFunding] = useState('Conto Condiviso');
  const [renNotes, setRenNotes] = useState('');
  const [savingRen, setSavingRen] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [postingComment, setPostingComment] = useState(false);

  const fundingOptions = useMemo(() => getFundingSourceOptions(dataset.config), [dataset.config]);

  if (!zone) return null;

  const currency = dataset.config.currency;
  const zoneFurniture = dataset.furniture.filter((f) => f.zoneId === zone.id);
  const zoneRenovations = dataset.renovations.filter((r) => r.zoneId === zone.id);
  const zoneComments = [...dataset.comments]
    .filter((c) => c.zoneId === zone.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totals = summarizeZoneTotals(zone.id, dataset.furniture, dataset.renovations);
  const energy = computeZoneEnergy(zone, dataset.config);
  const totalHomeAnnualKwh = dataset.zones.reduce(
    (s, z) => s + computeZoneEnergy(z, dataset.config).annualKwh,
    0
  );
  const energySharePct =
    totalHomeAnnualKwh > 0 ? Math.round((energy.annualKwh / totalHomeAnnualKwh) * 100) : 0;

  const resetFurnForm = () => {
    setEditingFurnId(null);
    setFurnName('');
    setFurnCat('Arredo');
    setFurnStatus('Pianificato');
    setFurnEst('');
    setFurnAct('');
    setFurnFunding('Conto Condiviso');
    setFurnVendor('');
    setFurnUrl('');
    setFurnNotes('');
    setFurnInstallment(false);
    setInstCount('12');
    setInstPaid('0');
    setInstMonthly('');
    setInstStart('');
    setInstEnd('');
  };

  const openEditFurniture = (item: FurnitureItem) => {
    setEditingFurnId(item.id);
    setFurnName(item.name);
    setFurnCat(item.category);
    setFurnStatus(item.status);
    setFurnEst(String(item.estimatedCost || ''));
    setFurnAct(String(item.actualCost || ''));
    setFurnFunding(item.fundingSource);
    setFurnVendor(item.vendor);
    setFurnUrl(item.productUrl);
    setFurnNotes(item.notes);
    setFurnInstallment(item.isInstallment);
    setInstCount(String(item.installmentCount || 12));
    setInstPaid(String(item.installmentPaidCount || 0));
    setInstMonthly(String(item.installmentMonthly || ''));
    setInstStart(item.installmentStartDate);
    setInstEnd(item.installmentEndDate);
    setShowFurnForm(true);
  };

  const handleSaveFurniture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!furnName.trim()) return;
    setSavingFurn(true);
    try {
      const est = Number(furnEst) || 0;
      const act = Number(furnAct) || 0;
      const count = furnInstallment ? Math.max(1, Number(instCount) || 12) : 0;
      const total = furnInstallment ? act || est : 0;
      const monthly = furnInstallment
        ? Number(instMonthly) || (count > 0 ? Number((total / count).toFixed(2)) : 0)
        : 0;

      const item: FurnitureItem = {
        id: editingFurnId || generateId('furn'),
        zoneId: zone.id,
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
        installmentPaidCount: furnInstallment ? Math.min(count, Number(instPaid) || 0) : 0,
        installmentStartDate: furnInstallment ? instStart : '',
        installmentEndDate: furnInstallment ? instEnd : '',
        vendor: furnVendor.trim(),
        productUrl: furnUrl.trim(),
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

  const resetRenForm = () => {
    setEditingRenId(null);
    setRenTitle('');
    setRenStatus('Pianificato');
    setRenTarget('');
    setRenCompleted('');
    setRenEst('');
    setRenAct('');
    setRenContractor('');
    setRenContact('');
    setRenFunding('Conto Condiviso');
    setRenNotes('');
  };

  const openEditRenovation = (log: RenovationLog) => {
    setEditingRenId(log.id);
    setRenTitle(log.title);
    setRenStatus(log.status);
    setRenTarget(log.targetDate);
    setRenCompleted(log.completedDate);
    setRenEst(String(log.estimatedCost || ''));
    setRenAct(String(log.actualCost || ''));
    setRenContractor(log.contractor);
    setRenContact(log.contractorContact);
    setRenFunding(log.fundingSource);
    setRenNotes(log.notes);
    setShowRenForm(true);
  };

  const handleSaveRenovation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renTitle.trim()) return;
    setSavingRen(true);
    try {
      const log: RenovationLog = {
        id: editingRenId || generateId('ren'),
        zoneId: zone.id,
        title: renTitle.trim(),
        status: renStatus,
        targetDate: renTarget,
        completedDate: renCompleted,
        estimatedCost: Number(renEst) || 0,
        actualCost: Number(renAct) || 0,
        contractor: renContractor.trim(),
        contractorContact: renContact.trim(),
        fundingSource: renFunding,
        notes: renNotes.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveRenovation(log);
      resetRenForm();
      setShowRenForm(false);
    } finally {
      setSavingRen(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await addComment({
        id: generateId('cmt'),
        zoneId: zone.id,
        authorName: user?.name || 'Comproprietario',
        authorEmail: user?.email || '',
        createdAt: new Date().toISOString(),
        contentMarkdown: commentText.trim(),
        tags: selectedTags,
      });
      setCommentText('');
      setSelectedTags([]);
    } finally {
      setPostingComment(false);
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end bg-stone-950/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="w-full sm:max-w-2xl bg-white dark:bg-[#1B1917] h-[92dvh] sm:h-full rounded-t-3xl sm:rounded-none shadow-2xl border-t sm:border-t-0 sm:border-l border-stone-200 dark:border-stone-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-stone-50/70 dark:bg-stone-900/50">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        {/* Intestazione */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full mt-1.5 shrink-0 ring-4 ring-white dark:ring-stone-900 shadow-xs"
                style={{ backgroundColor: zone.color }}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {zone.name}
                  </h2>
                  <span className="rounded-full bg-stone-200/80 dark:bg-stone-800 px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-stone-700 dark:text-stone-300">
                    {zone.category}
                  </span>
                  <span className="rounded-full bg-amber-100/80 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-900 dark:text-amber-300 tabular-nums">
                    {zone.areaM2} m²
                  </span>
                </div>
                {zone.description && (
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-2">
                    {zone.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onExportZone(zone.id)}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-2 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 cursor-pointer"
                title="Esporta i dati di questa stanza per AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Esporta AI</span>
              </button>
              <button
                type="button"
                onClick={() => onEditZone(zone)}
                className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-2 sm:p-1.5 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                title="Modifica proprietà zona"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 sm:p-1.5 text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
                aria-label="Chiudi pannello stanza"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Riepilogo KPI Stanza */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200/80 dark:border-stone-800 px-2.5 sm:px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Arredo
              </div>
              <div className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {formatCurrency(totals.furnitureActual, currency)}
              </div>
              <div className="text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400 tabular-nums truncate">
                Stima {formatCurrency(totals.furnitureEstimated, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200/80 dark:border-stone-800 px-2.5 sm:px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Lavori
              </div>
              <div className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {formatCurrency(totals.renovationActual, currency)}
              </div>
              <div className="text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400 tabular-nums truncate">
                Stima {formatCurrency(totals.renovationEstimated, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200/80 dark:border-stone-800 px-2.5 sm:px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Energia
              </div>
              <div className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {Math.round(energy.monthlyKwh)} kWh
              </div>
              <div className="text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400 tabular-nums truncate">
                ~{formatCurrency(energy.monthlyCost, currency)}/mese
              </div>
            </div>
          </div>

          {/* Schede del pannello */}
          <div className="mt-3.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: 'furniture' as DrawerTab, label: `Arredo (${zoneFurniture.length})`, icon: Sofa },
              {
                id: 'renovations' as DrawerTab,
                label: `Lavori (${zoneRenovations.length})`,
                icon: Hammer,
              },
              { id: 'energy' as DrawerTab, label: 'Energia (m²)', icon: Zap },
              {
                id: 'comments' as DrawerTab,
                label: `Note (${zoneComments.length})`,
                icon: MessageSquareText,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                      : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-amber-300 dark:text-amber-700' : ''
                    }`}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Corpo del pannello */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 pb-safe">
          {/* SCHEDA 1: ARREDO */}
          {activeTab === 'furniture' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Arredo e Complementi
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Costi stimati ed effettivi, fonte e rateizzazioni.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetFurnForm();
                    setShowFurnForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 hover:bg-stone-800 dark:hover:bg-white shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>

              {showFurnForm && (
                <form
                  onSubmit={handleSaveFurniture}
                  className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/10 p-4 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                      {editingFurnId ? 'Modifica Elemento Arredo' : 'Nuovo Elemento Arredo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowFurnForm(false);
                        resetFurnForm();
                      }}
                      className="text-xs text-stone-500 dark:text-stone-400 cursor-pointer"
                    >
                      Annulla
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Nome Elemento *
                      </label>
                      <input
                        type="text"
                        required
                        value={furnName}
                        onChange={(e) => setFurnName(e.target.value)}
                        placeholder="es. Divano 3 Posti, Lampada a Sospensione"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Categoria
                      </label>
                      <input
                        type="text"
                        value={furnCat}
                        onChange={(e) => setFurnCat(e.target.value)}
                        placeholder="Sedute, Illuminazione..."
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Stato Acquisto
                      </label>
                      <select
                        value={furnStatus}
                        onChange={(e) => setFurnStatus(e.target.value as PurchaseStatus)}
                        className={INPUT_CLASS}
                      >
                        <option value="Pianificato">Pianificato</option>
                        <option value="Ordinato">Ordinato</option>
                        <option value="Consegnato/Installato">Consegnato/Installato</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Costo Stimato ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={furnEst}
                        onChange={(e) => setFurnEst(e.target.value)}
                        placeholder="0"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Costo Effettivo ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={furnAct}
                        onChange={(e) => setFurnAct(e.target.value)}
                        placeholder="0"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Fonte di Finanziamento
                      </label>
                      <select
                        value={furnFunding}
                        onChange={(e) => setFurnFunding(e.target.value)}
                        className={INPUT_CLASS}
                      >
                        {fundingOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Negozio / Fornitore
                      </label>
                      <input
                        type="text"
                        value={furnVendor}
                        onChange={(e) => setFurnVendor(e.target.value)}
                        placeholder="IKEA, Veneta Cucine..."
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Link Prodotto (opzionale)
                      </label>
                      <input
                        type="url"
                        value={furnUrl}
                        onChange={(e) => setFurnUrl(e.target.value)}
                        placeholder="https://..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1B1917] p-3 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={furnInstallment}
                        onChange={(e) => setFurnInstallment(e.target.checked)}
                        className="rounded border-stone-300"
                      />
                      <CreditCard className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                      Acquistato a Rate
                    </label>

                    {furnInstallment && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                            Numero Rate
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={instCount}
                            onChange={(e) => setInstCount(e.target.value)}
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                            Rate Pagate
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={instPaid}
                            onChange={(e) => setInstPaid(e.target.value)}
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                            Rata ({currency})
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={instMonthly}
                            onChange={(e) => setInstMonthly(e.target.value)}
                            placeholder="Auto"
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                            Data Inizio
                          </label>
                          <input
                            type="date"
                            value={instStart}
                            onChange={(e) => setInstStart(e.target.value)}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                            Data Fine
                          </label>
                          <input
                            type="date"
                            value={instEnd}
                            onChange={(e) => setInstEnd(e.target.value)}
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                      Note
                    </label>
                    <textarea
                      rows={2}
                      value={furnNotes}
                      onChange={(e) => setFurnNotes(e.target.value)}
                      placeholder="Misure, finiture, tempi di consegna..."
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={savingFurn}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingFurn ? 'Salvataggio...' : 'Salva Elemento'}
                    </button>
                  </div>
                </form>
              )}

              {zoneFurniture.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center">
                  <Sofa className="w-7 h-7 text-stone-300 dark:text-stone-600 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    Nessun arredo registrato
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    Aggiungi elementi pianificati o acquistati per {zone.name}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {zoneFurniture.map((item) => {
                    const remainingInst = Math.max(
                      0,
                      item.installmentCount - item.installmentPaidCount
                    );
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-4 hover:border-stone-300 dark:hover:border-stone-700 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                                {item.name}
                              </h4>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[item.status]}`}
                              >
                                {item.status}
                              </span>
                            </div>
                            <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>{item.category}</span>
                              {item.vendor && (
                                <>
                                  <span>•</span>
                                  <span>{item.vendor}</span>
                                </>
                              )}
                              <span>•</span>
                              <span className="font-medium text-stone-700 dark:text-stone-300">
                                Pagato da: {item.fundingSource}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {item.productUrl && (
                              <a
                                href={item.productUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-800 dark:hover:text-stone-100"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditFurniture(item)}
                              className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-800 dark:hover:text-stone-100 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Eliminare "${item.name}"?`)) {
                                  void deleteFurniture(item.id);
                                }
                              }}
                              className="rounded-lg p-2 text-stone-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-stone-100 dark:border-stone-800 text-xs">
                          <div className="flex items-center gap-4 tabular-nums">
                            <div>
                              <span className="text-stone-400">Stima: </span>
                              <span className="font-medium text-stone-700 dark:text-stone-300">
                                {formatCurrency(item.estimatedCost, currency)}
                              </span>
                            </div>
                            <div>
                              <span className="text-stone-400">Effettivo: </span>
                              <span className="font-semibold text-stone-900 dark:text-stone-100">
                                {item.actualCost > 0
                                  ? formatCurrency(item.actualCost, currency)
                                  : '—'}
                              </span>
                            </div>
                          </div>

                          {item.isInstallment && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-300 tabular-nums">
                              <CreditCard className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                              {formatCurrency(item.installmentMonthly, currency)}/mese ·{' '}
                              {item.installmentPaidCount}/{item.installmentCount} (residuo{' '}
                              {formatCurrency(remainingInst * item.installmentMonthly, currency)})
                            </span>
                          )}
                        </div>

                        {item.notes && (
                          <p className="mt-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                            {item.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* SCHEDA 2: LAVORI */}
          {activeTab === 'renovations' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Registro Lavori e Manutenzioni
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Interventi, imprese, date e costi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetRenForm();
                    setShowRenForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuovo Lavoro
                </button>
              </div>

              {showRenForm && (
                <form
                  onSubmit={handleSaveRenovation}
                  className="rounded-2xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/40 dark:bg-sky-500/10 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-sky-950 dark:text-sky-200">
                      {editingRenId ? 'Modifica Intervento' : 'Nuovo Intervento / Manutenzione'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowRenForm(false);
                        resetRenForm();
                      }}
                      className="text-xs text-stone-500 dark:text-stone-400 cursor-pointer"
                    >
                      Annulla
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Titolo Intervento *
                      </label>
                      <input
                        type="text"
                        required
                        value={renTitle}
                        onChange={(e) => setRenTitle(e.target.value)}
                        placeholder="es. Posa Parquet, Installazione Clima"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Stato
                      </label>
                      <select
                        value={renStatus}
                        onChange={(e) => setRenStatus(e.target.value as RenovationStatus)}
                        className={INPUT_CLASS}
                      >
                        <option value="Pianificato">Pianificato</option>
                        <option value="In Corso">In Corso</option>
                        <option value="Completato">Completato</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Fonte
                      </label>
                      <select
                        value={renFunding}
                        onChange={(e) => setRenFunding(e.target.value)}
                        className={INPUT_CLASS}
                      >
                        {fundingOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Data Prevista
                      </label>
                      <input
                        type="date"
                        value={renTarget}
                        onChange={(e) => setRenTarget(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Data Completamento
                      </label>
                      <input
                        type="date"
                        value={renCompleted}
                        onChange={(e) => setRenCompleted(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Costo Stimato ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={renEst}
                        onChange={(e) => setRenEst(e.target.value)}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Costo Effettivo ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={renAct}
                        onChange={(e) => setRenAct(e.target.value)}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Impresa / Tecnico
                      </label>
                      <input
                        type="text"
                        value={renContractor}
                        onChange={(e) => setRenContractor(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Contatto
                      </label>
                      <input
                        type="text"
                        value={renContact}
                        onChange={(e) => setRenContact(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Dettagli e Note
                      </label>
                      <textarea
                        rows={2}
                        value={renNotes}
                        onChange={(e) => setRenNotes(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingRen}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingRen ? 'Salvataggio...' : 'Salva Intervento'}
                    </button>
                  </div>
                </form>
              )}

              {zoneRenovations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center">
                  <Hammer className="w-7 h-7 text-stone-300 dark:text-stone-600 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    Nessun lavoro registrato
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    Traccia ristrutturazioni e manutenzioni per {zone.name}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {zoneRenovations.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                              {log.title}
                            </h4>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RENOVATION_BADGE[log.status]}`}
                            >
                              {log.status}
                            </span>
                          </div>
                          {log.contractor && (
                            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                              Impresa:{' '}
                              <strong className="text-stone-700 dark:text-stone-200">
                                {log.contractor}
                              </strong>
                              {log.contractorContact ? ` (${log.contractorContact})` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditRenovation(log)}
                            className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Eliminare "${log.title}"?`)) {
                                void deleteRenovation(log.id);
                              }
                            }}
                            className="rounded-lg p-2 text-stone-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400 tabular-nums pt-2 border-t border-stone-100 dark:border-stone-800">
                        {log.targetDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            Prevista: {log.targetDate}
                          </span>
                        )}
                        {log.completedDate && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            Completato: {log.completedDate}
                          </span>
                        )}
                        <span>Stima: {formatCurrency(log.estimatedCost, currency)}</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          Effettivo:{' '}
                          {log.actualCost > 0 ? formatCurrency(log.actualCost, currency) : '—'}
                        </span>
                        <span>Fondo: {log.fundingSource}</span>
                      </div>

                      {log.notes && (
                        <p className="text-xs text-stone-600 dark:text-stone-400">{log.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* SCHEDA 3: ENERGIA */}
          {activeTab === 'energy' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-900 to-stone-900 text-white p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <Zap className="w-4 h-4" />
                    Stima Energetica su Base m²
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium">
                    {energySharePct}% del totale casa
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-stone-300">Consumo Annuo Stimato</div>
                    <div className="text-2xl font-bold tabular-nums mt-0.5">
                      {Math.round(energy.annualKwh).toLocaleString('it-IT')} kWh
                    </div>
                    <div className="text-xs text-emerald-300 tabular-nums mt-0.5">
                      {formatCurrency(energy.annualCost, currency)} / anno
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-300">Media Mensile</div>
                    <div className="text-2xl font-bold tabular-nums mt-0.5">
                      {Math.round(energy.monthlyKwh).toLocaleString('it-IT')} kWh
                    </div>
                    <div className="text-xs text-emerald-300 tabular-nums mt-0.5">
                      {formatCurrency(energy.monthlyCost, currency)} / mese
                    </div>
                  </div>
                </div>
              </div>

              {energy.annualKwh > 0 ? (
                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-4 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Ripartizione Stimata per Utilizzo
                  </h4>
                  {[
                    {
                      label: 'Riscaldamento e Climatizzazione (HVAC)',
                      kwh: energy.breakdown.hvacKwh,
                      color: 'bg-amber-600',
                    },
                    {
                      label: 'Elettrodomestici e Prese',
                      kwh: energy.breakdown.appliancesKwh,
                      color: 'bg-emerald-600',
                    },
                    {
                      label: 'Illuminazione',
                      kwh: energy.breakdown.lightingKwh,
                      color: 'bg-sky-600',
                    },
                  ].map((row) => {
                    const pct = Math.round((row.kwh / energy.annualKwh) * 100);
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {row.label}
                          </span>
                          <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                            {Math.round(row.kwh)} kWh/anno ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/50 p-4 text-xs text-stone-600 dark:text-stone-400">
                  Il fattore energetico è impostato a <strong>0x</strong>. Modifica questa zona se
                  desideri includerla nel calcolo.
                </div>
              )}

              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/40 p-4 text-xs text-stone-600 dark:text-stone-400 space-y-1.5">
                <div className="font-semibold text-stone-800 dark:text-stone-200">
                  Formula di Calcolo
                </div>
                <p className="font-mono text-[11px] bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg px-3 py-2 text-stone-800 dark:text-stone-200">
                  {zone.areaM2} m² × {dataset.config.baselineKwhPerM2Year} kWh/m²/anno ×{' '}
                  {zone.energyFactor}x = {Math.round(energy.annualKwh)} kWh/anno @{' '}
                  {dataset.config.energyRateKwhEur} {currency}/kWh
                </p>
              </div>
            </div>
          )}

          {/* SCHEDA 4: NOTE */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <form
                onSubmit={handlePostComment}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                    Aggiungi Nota Narrativa
                  </label>
                  <span className="text-[10px] text-stone-400">Markdown supportato</span>
                </div>
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Annota idee di design, misure, preventivi o decisioni condivise..."
                  className={INPUT_CLASS}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {NOTE_TAGS.map((tag) => {
                      const selected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer ${
                            selected
                              ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                              : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    disabled={postingComment || !commentText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {postingComment ? 'Pubblicazione...' : 'Pubblica'}
                  </button>
                </div>
              </form>

              {zoneComments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center">
                  <MessageSquareText className="w-7 h-7 text-stone-300 dark:text-stone-600 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    Nessuna nota presente
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {zoneComments.map((cmt) => (
                    <article
                      key={cmt.id}
                      className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-stone-900 dark:bg-amber-400/20 text-amber-300 text-[10px] font-bold flex items-center justify-center uppercase">
                            {cmt.authorName.slice(0, 1)}
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                              {cmt.authorName}
                            </span>
                            <span className="text-[11px] text-stone-400 ml-2">
                              {new Date(cmt.createdAt).toLocaleDateString('it-IT', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Eliminare questa nota?')) {
                              void deleteComment(cmt.id);
                            }
                          }}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <SimpleMarkdown content={cmt.contentMarkdown} />

                      {cmt.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {cmt.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-stone-100 dark:bg-stone-800 px-2 py-0.5 text-[10px] font-medium text-stone-600 dark:text-stone-300"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
