import React, { useState } from 'react';
import { Save, Trash2, X } from 'lucide-react';
import type { PointCoord, Zone, ZoneCategory, ZoneShapeType } from '../../types/models';
import { generateId } from '../../utils/calculations';

interface ZoneFormModalProps {
  initialZone?: Zone | null;
  draftShape?: {
    shapeType: ZoneShapeType;
    coordinates: PointCoord[];
  } | null;
  onSave: (zone: Zone) => Promise<void>;
  onDelete?: (zoneId: string) => Promise<void>;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#C2410C',
  '#15803D',
  '#0369A1',
  '#7C3AED',
  '#B45309',
  '#0F766E',
  '#92400E',
  '#BE123C',
];

const ENERGY_PRESETS = [
  { label: 'Cucina / Elettrodomestici (1.4x)', value: 1.4 },
  { label: 'Soggiorno / Stanza Standard (1.0x)', value: 1.0 },
  { label: 'Camera da Letto (0.8x)', value: 0.8 },
  { label: 'Corridoio / Esterno (0.2x)', value: 0.2 },
  { label: 'Componente Strutturale (0x)', value: 0 },
];

export const ZoneFormModal: React.FC<ZoneFormModalProps> = ({
  initialZone,
  draftShape,
  onSave,
  onDelete,
  onClose,
}) => {
  const isEditing = Boolean(initialZone);
  const [name, setName] = useState(initialZone?.name || '');
  const [category, setCategory] = useState<ZoneCategory>(initialZone?.category || 'Stanza');
  const [areaM2, setAreaM2] = useState(String(initialZone?.areaM2 ?? 16));
  const [energyFactor, setEnergyFactor] = useState(String(initialZone?.energyFactor ?? 1.0));
  const [color, setColor] = useState(initialZone?.color || COLOR_SWATCHES[0]);
  const [description, setDescription] = useState(initialZone?.description || '');
  const [saving, setSaving] = useState(false);

  const shapeType: ZoneShapeType = initialZone?.shapeType || draftShape?.shapeType || 'pin';
  const coordinates: PointCoord[] =
    initialZone?.coordinates || draftShape?.coordinates || [{ x: 50, y: 50 }];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const zone: Zone = {
        id: initialZone?.id || generateId('zone'),
        name: name.trim(),
        category,
        areaM2: Math.max(0, Number(areaM2) || 0),
        shapeType,
        coordinates,
        color,
        energyFactor: Math.max(0, Number(energyFactor) || 0),
        description: description.trim(),
        updatedAt: new Date().toISOString(),
      };
      await onSave(zone);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialZone || !onDelete) return;
    if (!window.confirm(`Rimuovere la zona "${initialZone.name}" dalla planimetria?`)) return;
    setSaving(true);
    try {
      await onDelete(initialZone.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
          <div>
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              {isEditing
                ? 'Modifica Stanza / Zona'
                : shapeType === 'polygon'
                ? 'Nuova Zona Poligonale'
                : 'Nuovo Pin sulla Planimetria'}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {shapeType === 'polygon'
                ? `${coordinates.length} vertici mappati sulla planimetria`
                : `Pin posizionato a X ${coordinates[0]?.x.toFixed(1)}%, Y ${coordinates[0]?.y.toFixed(1)}%`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto pb-safe">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Nome Stanza o Componente *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="es. Soggiorno, Cucina, Parquet Rovere, Caldaia"
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3.5 py-2.5 sm:py-2 text-base sm:text-sm text-stone-900 dark:text-stone-100 focus:border-amber-700 dark:focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as ZoneCategory;
                  setCategory(nextCat);
                  if (nextCat === 'Strutturale') setEnergyFactor('0');
                }}
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
              >
                <option value="Stanza">Stanza</option>
                <option value="Strutturale">Componente Strutturale</option>
                <option value="Impianti">Impianti / Locale Tecnico</option>
                <option value="Esterno">Esterno / Balcone</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Superficie (m²)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={areaM2}
                onChange={(e) => setAreaM2(e.target.value)}
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-sm tabular-nums text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Fattore Energetico (stima m²)
              </label>
              <span className="text-[11px] text-stone-400">0 = escluso</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                max="4"
                step="0.05"
                value={energyFactor}
                onChange={(e) => setEnergyFactor(e.target.value)}
                className="rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-sm tabular-nums text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
              />
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== '') setEnergyFactor(e.target.value);
                }}
                className="rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-sm sm:text-xs text-stone-700 dark:text-stone-300 focus:border-amber-700 focus:outline-none"
              >
                <option value="">Scegli preset...</option>
                {ENERGY_PRESETS.map((p) => (
                  <option key={p.label} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Colore Zona
            </label>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full transition cursor-pointer ${
                    color === swatch
                      ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-stone-100 dark:ring-offset-[#1B1917] scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch }}
                  aria-label={`Seleziona colore ${swatch}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Descrizione breve
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Stile, materiali, finiture o note strutturali..."
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3.5 py-2 text-base sm:text-sm text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800">
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Elimina
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-2.5 sm:py-2 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 hover:bg-stone-800 dark:hover:bg-white disabled:opacity-50 transition cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Salvataggio...' : 'Salva Zona'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
