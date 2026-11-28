import React, { useMemo, useState } from 'react';
import {
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type { DocumentCategory, DocumentItem } from '../../types/models';
import { generateId } from '../../utils/calculations';

interface DocumentsModuleProps {
  onExportDocuments: () => void;
}

const DOC_CATEGORIES: DocumentCategory[] = [
  'Atti Notarili (Rogito)',
  'Mutuo e Ammortamento',
  'Visure Catastali e Planimetrie',
  'Fatture, Ricevute e Garanzie',
  'Altro',
];

const INPUT_CLASS =
  'w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-xs text-stone-900 dark:text-stone-100 focus:border-amber-700 dark:focus:border-amber-500 focus:outline-none';

export const DocumentsModule: React.FC<DocumentsModuleProps> = ({ onExportDocuments }) => {
  const { user, dataset, saveDocument, deleteDocument } = useHomeData();
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('Atti Notarili (Rogito)');
  const [title, setTitle] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [docDate, setDocDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const zoneMap = useMemo(
    () => new Map(dataset.zones.map((z) => [z.id, z.name])),
    [dataset.zones]
  );

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.documents.filter((d) => {
      if (selectedCat !== 'ALL' && d.category !== selectedCat) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !d.notes.toLowerCase().includes(q) &&
        !d.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dataset.documents, selectedCat, search]);

  const resetForm = () => {
    setEditingId(null);
    setCategory('Atti Notarili (Rogito)');
    setTitle('');
    setDriveUrl('');
    setZoneId('');
    setDocDate(new Date().toISOString().slice(0, 10));
    setNotes('');
  };

  const openEdit = (doc: DocumentItem) => {
    setEditingId(doc.id);
    setCategory(doc.category);
    setTitle(doc.title);
    setDriveUrl(doc.driveUrl);
    setZoneId(doc.zoneId);
    setDocDate(doc.documentDate);
    setNotes(doc.notes);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !driveUrl.trim()) return;
    setSaving(true);
    try {
      const doc: DocumentItem = {
        id: editingId || generateId('doc'),
        category,
        title: title.trim(),
        driveUrl: driveUrl.trim(),
        zoneId,
        documentDate: docDate,
        notes: notes.trim(),
        uploadedBy: user?.name || 'Comproprietario',
        updatedAt: new Date().toISOString(),
      };
      await saveDocument(doc);
      resetForm();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 tracking-tight">
            Archivio Documenti
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
            Indice rapido dei vostri documenti su Google Drive: rogito, mutuo, visure e garanzie.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportDocuments}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1917] px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            Esporta AI
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((v) => !v);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Aggiungi Link Drive
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/10 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              {editingId ? 'Modifica Collegamento Documento' : 'Nuovo Documento Google Drive'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-stone-500 dark:text-stone-400 cursor-pointer"
            >
              Annulla
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className={INPUT_CLASS}
              >
                {DOC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Stanza Collegata (opz.)
              </label>
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Intera Proprietà</option>
                {dataset.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Titolo Documento *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="es. Rogito Notaio Rossi, Garanzia Cucina PDF"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                URL Google Drive *
              </label>
              <input
                type="url"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Data Documento
              </label>
              <input
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Note
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Salvataggio...' : 'Salva Documento'}
            </button>
          </div>
        </form>
      )}

      {/* Filtri scorrevoli su mobile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCat('ALL')}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCat === 'ALL'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                : 'bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
            }`}
          >
            Tutti ({dataset.documents.length})
          </button>
          {DOC_CATEGORIES.map((cat) => {
            const count = dataset.documents.filter((d) => d.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCat === cat
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                    : 'bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca documenti..."
            className="w-full sm:w-56 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1917] pl-8 pr-3 py-2 sm:py-1.5 text-base sm:text-xs text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
          />
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1917] p-10 text-center">
          <FolderOpen className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
            Nessun documento trovato
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            Aggiungi link di Google Drive per rogito, visure, mutuo e fatture.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 text-amber-800 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {doc.category}
                    </span>
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mt-0.5 leading-snug">
                      {doc.title}
                    </h3>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 flex flex-wrap gap-x-2">
                      <span>{doc.documentDate || 'Senza data'}</span>
                      {doc.zoneId && zoneMap.get(doc.zoneId) && (
                        <>
                          <span>•</span>
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            {zoneMap.get(doc.zoneId)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(doc)}
                    className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Eliminare "${doc.title}"?`)) {
                        void deleteDocument(doc.id);
                      }
                    }}
                    className="rounded-lg p-2 text-stone-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {doc.notes && (
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  {doc.notes}
                </p>
              )}

              <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
                <a
                  href={doc.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-400 hover:text-amber-950 dark:hover:text-amber-300"
                >
                  Apri su Google Drive
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
