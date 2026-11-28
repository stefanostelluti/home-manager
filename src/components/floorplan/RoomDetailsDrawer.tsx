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
  Pianificato: 'bg-stone-100 text-stone-700 border-stone-200',
  Ordinato: 'bg-amber-50 text-amber-800 border-amber-200',
  'Consegnato/Installato': 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const RENOVATION_BADGE: Record<RenovationStatus, string> = {
  Pianificato: 'bg-stone-100 text-stone-700 border-stone-200',
  'In Corso': 'bg-sky-50 text-sky-800 border-sky-200',
  Completato: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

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

  // Stato form Arredo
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

  // Stato form Ristrutturazioni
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

  // Stato compositore Note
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
      className="fixed inset-0 z-40 flex justify-end bg-stone-950/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-stone-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Intestazione */}
        <div className="px-6 py-4 border-b border-stone-200 bg-stone-50/70">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full mt-1.5 shrink-0 ring-4 ring-white shadow-xs"
                style={{ backgroundColor: zone.color }}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-stone-900 truncate">{zone.name}</h2>
                  <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                    {zone.category}
                  </span>
                  <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 tabular-nums">
                    {zone.areaM2} m²
                  </span>
                </div>
                {zone.description && (
                  <p className="text-xs text-stone-500 mt-1 line-clamp-2">{zone.description}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onExportZone(zone.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                title="Esporta i dati di questa stanza per AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Esporta AI</span>
              </button>
              <button
                type="button"
                onClick={() => onEditZone(zone)}
                className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                title="Modifica proprietà zona"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer"
                aria-label="Chiudi pannello stanza"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Riepilogo KPI Stanza */}
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-white border border-stone-200/80 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Arredo
              </div>
              <div className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {formatCurrency(totals.furnitureActual, currency)}
              </div>
              <div className="text-[11px] text-stone-500 tabular-nums">
                Stima {formatCurrency(totals.furnitureEstimated, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-stone-200/80 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Lavori
              </div>
              <div className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {formatCurrency(totals.renovationActual, currency)}
              </div>
              <div className="text-[11px] text-stone-500 tabular-nums">
                Stima {formatCurrency(totals.renovationEstimated, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-stone-200/80 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Energia Stimata
              </div>
              <div className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {Math.round(energy.monthlyKwh)} kWh/mese
              </div>
              <div className="text-[11px] text-stone-500 tabular-nums">
                ~{formatCurrency(energy.monthlyCost, currency)}/mese
              </div>
            </div>
          </div>

          {/* Schede del pannello */}
          <div className="mt-4 flex gap-1 overflow-x-auto pb-0.5">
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
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-300' : ''}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Corpo del pannello */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* SCHEDA 1: ARREDO E SPESE */}
          {activeTab === 'furniture' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Arredo e Complementi</h3>
                  <p className="text-xs text-stone-500">
                    Gestisci costi stimati ed effettivi, fonte di pagamento e rateizzazioni.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetFurnForm();
                    setShowFurnForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>

              {showFurnForm && (
                <form
                  onSubmit={handleSaveFurniture}
                  className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-950">
                      {editingFurnId ? 'Modifica Elemento Arredo' : 'Nuovo Elemento Arredo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowFurnForm(false);
                        resetFurnForm();
                      }}
                      className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      Annulla
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Nome Elemento *
                      </label>
                      <input
                        type="text"
                        required
                        value={furnName}
                        onChange={(e) => setFurnName(e.target.value)}
                        placeholder="es. Divano 3 Posti, Lampada a Sospensione"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Categoria
                      </label>
                      <input
                        type="text"
                        value={furnCat}
                        onChange={(e) => setFurnCat(e.target.value)}
                        placeholder="Sedute, Illuminazione, Elettrodomestici..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Stato Acquisto
                      </label>
                      <select
                        value={furnStatus}
                        onChange={(e) => setFurnStatus(e.target.value as PurchaseStatus)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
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
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-amber-700 focus:outline-none"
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
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-amber-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Fonte di Finanziamento
                      </label>
                      <select
                        value={furnFunding}
                        onChange={(e) => setFurnFunding(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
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
                        placeholder="IKEA, Veneta Cucine..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Link Prodotto (opzionale)
                      </label>
                      <input
                        type="url"
                        value={furnUrl}
                        onChange={(e) => setFurnUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Opzione Rateizzazione */}
                  <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={furnInstallment}
                        onChange={(e) => setFurnInstallment(e.target.checked)}
                        className="rounded border-stone-300 text-amber-700 focus:ring-amber-700"
                      />
                      <CreditCard className="w-3.5 h-3.5 text-amber-700" />
                      Acquistato a Rate
                    </label>

                    {furnInstallment && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                            Numero Rate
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
                            Data Inizio
                          </label>
                          <input
                            type="date"
                            value={instStart}
                            onChange={(e) => setInstStart(e.target.value)}
                            className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-600 mb-1">
                            Data Fine
                          </label>
                          <input
                            type="date"
                            value={instEnd}
                            onChange={(e) => setInstEnd(e.target.value)}
                            className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                      Note
                    </label>
                    <textarea
                      rows={2}
                      value={furnNotes}
                      onChange={(e) => setFurnNotes(e.target.value)}
                      placeholder="Misure, finiture, tempi di consegna..."
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={savingFurn}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingFurn ? 'Salvataggio...' : 'Salva Elemento'}
                    </button>
                  </div>
                </form>
              )}

              {zoneFurniture.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center">
                  <Sofa className="w-7 h-7 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700">Nessun arredo registrato</p>
                  <p className="text-xs text-stone-500 mt-1">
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
                        className="rounded-2xl border border-stone-200 bg-white p-4 hover:border-stone-300 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-semibold text-stone-900">{item.name}</h4>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[item.status]}`}
                              >
                                {item.status}
                              </span>
                            </div>
                            <div className="text-xs text-stone-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>{item.category}</span>
                              {item.vendor && (
                                <>
                                  <span>•</span>
                                  <span>{item.vendor}</span>
                                </>
                              )}
                              <span>•</span>
                              <span className="font-medium text-stone-700">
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
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                                title="Apri link prodotto"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditFurniture(item)}
                              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                              title="Modifica elemento"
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
                              className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              title="Elimina elemento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-stone-100 text-xs">
                          <div className="flex items-center gap-4 tabular-nums">
                            <div>
                              <span className="text-stone-400">Stima: </span>
                              <span className="font-medium text-stone-700">
                                {formatCurrency(item.estimatedCost, currency)}
                              </span>
                            </div>
                            <div>
                              <span className="text-stone-400">Effettivo: </span>
                              <span className="font-semibold text-stone-900">
                                {item.actualCost > 0
                                  ? formatCurrency(item.actualCost, currency)
                                  : '—'}
                              </span>
                            </div>
                          </div>

                          {item.isInstallment && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-900 tabular-nums">
                              <CreditCard className="w-3 h-3 text-amber-700" />
                              {formatCurrency(item.installmentMonthly, currency)}/mese ·{' '}
                              {item.installmentPaidCount}/{item.installmentCount} pagate (residuo{' '}
                              {formatCurrency(remainingInst * item.installmentMonthly, currency)})
                            </span>
                          )}
                        </div>

                        {item.notes && (
                          <p className="mt-2 text-xs text-stone-600 leading-relaxed">{item.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* SCHEDA 2: RISTRUTTURAZIONI E MANUTENZIONI */}
          {activeTab === 'renovations' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">
                    Registro Lavori e Manutenzioni
                  </h3>
                  <p className="text-xs text-stone-500">
                    Interventi storici e pianificati, imprese, date previste/effettive e costi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetRenForm();
                    setShowRenForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuovo Lavoro
                </button>
              </div>

              {showRenForm && (
                <form
                  onSubmit={handleSaveRenovation}
                  className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-sky-950">
                      {editingRenId ? 'Modifica Intervento' : 'Nuovo Intervento / Manutenzione'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowRenForm(false);
                        resetRenForm();
                      }}
                      className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      Annulla
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Titolo Intervento *
                      </label>
                      <input
                        type="text"
                        required
                        value={renTitle}
                        onChange={(e) => setRenTitle(e.target.value)}
                        placeholder="es. Posa Parquet, Installazione Clima Dual-Split"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Stato
                      </label>
                      <select
                        value={renStatus}
                        onChange={(e) => setRenStatus(e.target.value as RenovationStatus)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="Pianificato">Pianificato</option>
                        <option value="In Corso">In Corso</option>
                        <option value="Completato">Completato</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Fonte di Finanziamento
                      </label>
                      <select
                        value={renFunding}
                        onChange={(e) => setRenFunding(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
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
                        Data Prevista
                      </label>
                      <input
                        type="date"
                        value={renTarget}
                        onChange={(e) => setRenTarget(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Data Completamento
                      </label>
                      <input
                        type="date"
                        value={renCompleted}
                        onChange={(e) => setRenCompleted(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Costo Stimato ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={renEst}
                        onChange={(e) => setRenEst(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Costo Effettivo ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={renAct}
                        onChange={(e) => setRenAct(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Impresa / Tecnico
                      </label>
                      <input
                        type="text"
                        value={renContractor}
                        onChange={(e) => setRenContractor(e.target.value)}
                        placeholder="Nome ditta o artigiano"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Contatto Impresa
                      </label>
                      <input
                        type="text"
                        value={renContact}
                        onChange={(e) => setRenContact(e.target.value)}
                        placeholder="Telefono o email"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Dettagli e Note
                      </label>
                      <textarea
                        rows={2}
                        value={renNotes}
                        onChange={(e) => setRenNotes(e.target.value)}
                        placeholder="Garanzie, detrazioni fiscali, stato avanzamento..."
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingRen}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingRen ? 'Salvataggio...' : 'Salva Intervento'}
                    </button>
                  </div>
                </form>
              )}

              {zoneRenovations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center">
                  <Hammer className="w-7 h-7 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700">Nessun lavoro registrato</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Traccia ristrutturazioni, preventivi e manutenzioni per {zone.name}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {zoneRenovations.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-semibold text-stone-900">{log.title}</h4>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RENOVATION_BADGE[log.status]}`}
                            >
                              {log.status}
                            </span>
                          </div>
                          {log.contractor && (
                            <p className="text-xs text-stone-500 mt-0.5">
                              Impresa: <strong className="text-stone-700">{log.contractor}</strong>
                              {log.contractorContact ? ` (${log.contractorContact})` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditRenovation(log)}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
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
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 tabular-nums pt-2 border-t border-stone-100">
                        {log.targetDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            Prevista: {log.targetDate}
                          </span>
                        )}
                        {log.completedDate && (
                          <span className="text-emerald-700 font-medium">
                            Completato: {log.completedDate}
                          </span>
                        )}
                        <span>Stima: {formatCurrency(log.estimatedCost, currency)}</span>
                        <span className="font-semibold text-stone-900">
                          Effettivo:{' '}
                          {log.actualCost > 0 ? formatCurrency(log.actualCost, currency) : '—'}
                        </span>
                        <span className="text-stone-500">Fondo: {log.fundingSource}</span>
                      </div>

                      {log.notes && <p className="text-xs text-stone-600">{log.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* SCHEDA 3: STIMA ENERGETICA (su base m²) */}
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
                <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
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
                          <span className="font-medium text-stone-700">{row.label}</span>
                          <span className="text-stone-500 tabular-nums">
                            {Math.round(row.kwh)} kWh/anno ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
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
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600">
                  Il fattore energetico è impostato a <strong>0x</strong> (tipico per componenti
                  strutturali come il parquet). Modifica questa zona se desideri includerla nel
                  calcolo.
                </div>
              )}

              <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 text-xs text-stone-600 space-y-1.5">
                <div className="font-semibold text-stone-800">Formula di Calcolo</div>
                <p className="font-mono text-[11px] bg-white border border-stone-200 rounded-lg px-3 py-2 text-stone-800">
                  {zone.areaM2} m² × {dataset.config.baselineKwhPerM2Year} kWh/m²/anno × fattore{' '}
                  {zone.energyFactor}x = {Math.round(energy.annualKwh)} kWh/anno @{' '}
                  {dataset.config.energyRateKwhEur} {currency}/kWh
                </p>
                <p className="text-[11px] text-stone-500">
                  Puoi modificare il consumo base per m² e la tariffa elettrica in{' '}
                  <strong>Fogli e Impostazioni</strong>. L’integrazione smart-meter in tempo reale
                  è prevista per la v2.
                </p>
              </div>
            </div>
          )}

          {/* SCHEDA 4: NOTE NARRATIVE E COMMENTI */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <form
                onSubmit={handlePostComment}
                className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-800">
                    Aggiungi Nota Narrativa (Markdown supportato)
                  </label>
                  <span className="text-[10px] text-stone-400">
                    **grassetto**, - elenco, ### titolo, [link](url)
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Annota idee di design, misure, preventivi o decisioni condivise..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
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
                              ? 'bg-stone-900 text-white'
                              : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {postingComment ? 'Pubblicazione...' : 'Pubblica Nota'}
                  </button>
                </div>
              </form>

              {zoneComments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center">
                  <MessageSquareText className="w-7 h-7 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700">Nessuna nota presente</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Raccogli qui pensieri progettuali e decisioni accanto ai numeri della stanza.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {zoneComments.map((cmt) => (
                    <article
                      key={cmt.id}
                      className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-stone-900 text-amber-300 text-[10px] font-bold flex items-center justify-center uppercase">
                            {cmt.authorName.slice(0, 1)}
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-stone-900">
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
                          className="rounded-lg p-1 text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          title="Elimina nota"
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
                              className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600"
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
