import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Hammer,
  ImagePlus,
  Layers,
  MapPin,
  MousePointer2,
  Pentagon,
  Sofa,
  Sparkles,
  Undo2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import type { PointCoord, Zone, ZoneShapeType } from '../../types/models';
import {
  computeZoneEnergy,
  formatCurrency,
  getPolygonCentroid,
  summarizeZoneTotals,
} from '../../utils/calculations';
import { RoomDetailsDrawer } from './RoomDetailsDrawer';
import { ZoneFormModal } from './ZoneFormModal';

interface FloorPlanHubProps {
  onExportZone: (zoneId: string) => void;
  onExportAllRooms: () => void;
}

type CanvasMode = 'select' | 'pin' | 'polygon';

export const FloorPlanHub: React.FC<FloorPlanHubProps> = ({
  onExportZone,
  onExportAllRooms,
}) => {
  const { dataset, saveZone, deleteZone, saveConfig, pushToast } = useHomeData();
  const [mode, setMode] = useState<CanvasMode>('select');
  const [showLabels, setShowLabels] = useState(true);
  const [zoom, setZoom] = useState<number>(1);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [draftShape, setDraftShape] = useState<{
    shapeType: ZoneShapeType;
    coordinates: PointCoord[];
  } | null>(null);
  const [polygonPoints, setPolygonPoints] = useState<PointCoord[]>([]);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState(dataset.config.floorplanImageUrl);
  const [savingImage, setSavingImage] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const currency = dataset.config.currency;

  const selectedZone = useMemo(
    () => dataset.zones.find((z) => z.id === selectedZoneId) || null,
    [dataset.zones, selectedZoneId]
  );

  const summary = useMemo(() => {
    const roomArea = dataset.zones
      .filter((z) => z.category === 'Stanza' || z.category === 'Esterno' || z.category === 'Impianti')
      .reduce((s, z) => s + z.areaM2, 0);
    const furnEst = dataset.furniture.reduce((s, f) => s + f.estimatedCost, 0);
    const furnAct = dataset.furniture.reduce((s, f) => s + f.actualCost, 0);
    const renEst = dataset.renovations.reduce((s, r) => s + r.estimatedCost, 0);
    const renAct = dataset.renovations.reduce((s, r) => s + r.actualCost, 0);
    const annualKwh = dataset.zones.reduce(
      (s, z) => s + computeZoneEnergy(z, dataset.config).annualKwh,
      0
    );
    return {
      roomArea,
      furnEst,
      furnAct,
      renEst,
      renAct,
      annualKwh,
      annualEnergyCost: annualKwh * dataset.config.energyRateKwhEur,
    };
  }, [dataset]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'select') return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));
    const clamped: PointCoord = {
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    };

    if (mode === 'pin') {
      setDraftShape({ shapeType: 'pin', coordinates: [clamped] });
      setMode('select');
      return;
    }

    if (mode === 'polygon') {
      setPolygonPoints((prev) => [...prev, clamped]);
    }
  };

  const finishPolygon = () => {
    if (polygonPoints.length < 3) {
      pushToast('info', 'Posiziona almeno 3 vertici sulla planimetria per chiudere una zona.');
      return;
    }
    setDraftShape({ shapeType: 'polygon', coordinates: polygonPoints });
    setPolygonPoints([]);
    setMode('select');
  };

  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3_500_000) {
      pushToast(
        'error',
        'L’immagine supera i 3,5 MB. Usa un file JPG/WebP compresso oppure un URL pubblico.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrlInput(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveFloorplanImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrlInput.trim()) return;
    setSavingImage(true);
    try {
      await saveConfig({
        ...dataset.config,
        floorplanImageUrl: imageUrlInput.trim(),
      });
      setShowImageModal(false);
    } finally {
      setSavingImage(false);
    }
  };

  const cycleZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Number((prev + delta).toFixed(1));
      return Math.max(1, Math.min(2.2, next));
    });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Intestazione */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 tracking-tight">
            Planimetria Interattiva
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
            Tocca una stanza o un pin per gestire arredi, rate, lavori, consumi stimati e note.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportAllRooms}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1917] px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
          Esporta Planimetria per AI
        </button>
      </div>

      {/* Schede KPI (compattate 2x2 su mobile, 4 colonne desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-stone-500 dark:text-stone-400">
            <span>Superficie</span>
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-400 dark:text-stone-500" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
            {summary.roomArea} m²
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
            {dataset.zones.length} zone mappate
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-stone-500 dark:text-stone-400">
            <span>Arredo</span>
            <Sofa className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700 dark:text-amber-400" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
            {formatCurrency(summary.furnAct, currency)}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5 truncate">
            su {formatCurrency(summary.furnEst, currency)} stimati
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-stone-500 dark:text-stone-400">
            <span>Lavori</span>
            <Hammer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-700 dark:text-sky-400" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
            {formatCurrency(summary.renAct, currency)}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5 truncate">
            su {formatCurrency(summary.renEst, currency)} previsti
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-stone-500 dark:text-stone-400">
            <span>Energia</span>
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
            {Math.round(summary.annualKwh).toLocaleString('it-IT')} kWh
          </div>
          <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
            ~{formatCurrency(summary.annualEnergyCost, currency)} / anno
          </div>
        </div>
      </div>

      {/* Canvas Planimetria Interattiva */}
      <section className="rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
        {/* Barra strumenti scorrevole su mobile */}
        <div className="px-3.5 sm:px-5 py-3 border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('select');
                setPolygonPoints([]);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 sm:py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                mode === 'select'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                  : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              Seleziona
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('pin');
                setPolygonPoints([]);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 sm:py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                mode === 'pin'
                  ? 'bg-amber-700 text-white'
                  : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Pin
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('polygon');
                setPolygonPoints([]);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 sm:py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                mode === 'polygon'
                  ? 'bg-amber-700 text-white'
                  : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Pentagon className="w-3.5 h-3.5" />
              Disegna Zona
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Zoom Controls (comodissimo su telefono!) */}
            <div className="inline-flex items-center rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 p-0.5">
              <button
                type="button"
                onClick={() => cycleZoom(-0.4)}
                disabled={zoom <= 1}
                aria-label="Riduci zoom"
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-1.5 text-[11px] font-semibold tabular-nums text-stone-600 dark:text-stone-300 cursor-pointer"
                title="Ripristina zoom 1x"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => cycleZoom(0.4)}
                disabled={zoom >= 2.2}
                aria-label="Aumenta zoom"
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap cursor-pointer"
              title="Mostra o nascondi etichette"
            >
              {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {showLabels ? 'Etichette On' : 'Etichette Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setImageUrlInput(dataset.config.floorplanImageUrl);
                setShowImageModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap cursor-pointer"
              title="Cambia immagine planimetria"
            >
              <ImagePlus className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span className="hidden sm:inline">Immagine</span>
            </button>
          </div>
        </div>

        {/* Banner istruzioni disegno */}
        {mode !== 'select' && (
          <div className="px-4 sm:px-5 py-2.5 bg-amber-50 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-200">
            <span>
              {mode === 'pin'
                ? 'Tocca un punto sulla planimetria per posizionare il pin.'
                : `Tocca gli angoli (${polygonPoints.length} ${
                    polygonPoints.length === 1 ? 'punto' : 'punti'
                  }, minimo 3).`}
            </span>
            <div className="flex items-center gap-2">
              {mode === 'polygon' && polygonPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPolygonPoints((pts) => pts.slice(0, -1))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-500/40 px-2.5 py-1.5 font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Annulla
                </button>
              )}
              {mode === 'polygon' && polygonPoints.length >= 3 && (
                <button
                  type="button"
                  onClick={finishPolygon}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Completa
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode('select');
                  setPolygonPoints([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 px-2.5 py-1.5 font-medium text-stone-700 dark:text-stone-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Esci
              </button>
            </div>
          </div>
        )}

        {/* Area Planimetria Responsive con Zoom & Scroll Touch */}
        <div className="p-2.5 sm:p-5 bg-blueprint-dots overflow-auto">
          <div
            ref={canvasRef}
            onClick={handleCanvasClick}
            style={{ width: `${zoom * 100}%` }}
            className={`relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-700 bg-white shadow-sm select-none transition-[width] duration-200 ${
              mode !== 'select' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            <img
              src={
                dataset.config.floorplanImageUrl === '/default-floorplan.png'
                  ? `${import.meta.env.BASE_URL}default-floorplan.png`
                  : dataset.config.floorplanImageUrl ||
                    `${import.meta.env.BASE_URL}default-floorplan.png`
              }
              alt="Planimetria architettonica dall’alto della casa"
              draggable={false}
              className="block w-full h-auto dark:brightness-[0.94] dark:contrast-[1.03]"
            />

            {/* Livello Poligoni SVG */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {dataset.zones
                .filter((z) => z.shapeType === 'polygon' && z.coordinates.length >= 3)
                .map((zone) => {
                  const isHovered = hoveredZoneId === zone.id;
                  const isSelected = selectedZoneId === zone.id;
                  const pts = zone.coordinates.map((c) => `${c.x},${c.y}`).join(' ');
                  return (
                    <polygon
                      key={zone.id}
                      points={pts}
                      fill={zone.color}
                      fillOpacity={isSelected ? 0.34 : isHovered ? 0.25 : 0.14}
                      stroke={zone.color}
                      strokeWidth={isSelected || isHovered ? 0.55 : 0.32}
                      strokeOpacity={isSelected || isHovered ? 0.95 : 0.72}
                      className={
                        mode === 'select' ? 'pointer-events-auto cursor-pointer transition-all' : ''
                      }
                      onMouseEnter={() => setHoveredZoneId(zone.id)}
                      onMouseLeave={() => setHoveredZoneId(null)}
                      onClick={(ev) => {
                        if (mode !== 'select') return;
                        ev.stopPropagation();
                        setSelectedZoneId(zone.id);
                      }}
                    />
                  );
                })}

              {mode === 'polygon' && polygonPoints.length > 0 && (
                <>
                  <polyline
                    points={polygonPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill={polygonPoints.length >= 3 ? '#C2410C' : 'none'}
                    fillOpacity={0.18}
                    stroke="#C2410C"
                    strokeWidth="0.45"
                    strokeDasharray="1.2,0.8"
                  />
                  {polygonPoints.map((pt, i) => (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r="0.9"
                      fill="#FFFFFF"
                      stroke="#C2410C"
                      strokeWidth="0.4"
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Pin interattivi ed etichette delle stanze */}
            {dataset.zones.map((zone) => {
              const center = getPolygonCentroid(zone.coordinates);
              const isHovered = hoveredZoneId === zone.id;
              const isSelected = selectedZoneId === zone.id;
              const totals = summarizeZoneTotals(zone.id, dataset.furniture, dataset.renovations);

              if (zone.shapeType === 'pin') {
                return (
                  <button
                    key={zone.id}
                    type="button"
                    style={{ left: `${center.x}%`, top: `${center.y}%` }}
                    onMouseEnter={() => setHoveredZoneId(zone.id)}
                    onMouseLeave={() => setHoveredZoneId(null)}
                    onClick={(ev) => {
                      if (mode !== 'select') return;
                      ev.stopPropagation();
                      setSelectedZoneId(zone.id);
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center gap-1 rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[9px] sm:text-[11px] font-semibold text-white shadow-md ring-2 ring-white transition cursor-pointer ${
                      isHovered || isSelected ? 'scale-108 z-20' : ''
                    } ${mode !== 'select' ? 'pointer-events-none opacity-60' : ''}`}
                  >
                    <span
                      className="absolute inset-0 rounded-full -z-10"
                      style={{ backgroundColor: zone.color }}
                    />
                    <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                    {showLabels && <span className="whitespace-nowrap">{zone.name}</span>}
                  </button>
                );
              }

              if (!showLabels && !isHovered && !isSelected) return null;

              return (
                <button
                  key={`label-${zone.id}`}
                  type="button"
                  style={{ left: `${center.x}%`, top: `${center.y}%` }}
                  onMouseEnter={() => setHoveredZoneId(zone.id)}
                  onMouseLeave={() => setHoveredZoneId(null)}
                  onClick={(ev) => {
                    if (mode !== 'select') return;
                    ev.stopPropagation();
                    setSelectedZoneId(zone.id);
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 rounded-lg sm:rounded-xl bg-white/92 backdrop-blur-xs border px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-left shadow-sm transition cursor-pointer ${
                    isHovered || isSelected
                      ? 'scale-105 shadow-md border-stone-900 z-20'
                      : 'border-stone-200/90'
                  } ${mode !== 'select' ? 'pointer-events-none opacity-55' : ''}`}
                >
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <span
                      className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0"
                      style={{ backgroundColor: zone.color }}
                    />
                    <span className="text-[9px] sm:text-[11px] font-semibold text-stone-900 whitespace-nowrap">
                      {zone.name}
                    </span>
                  </div>
                  <div className="hidden md:flex items-center gap-1.5 text-[10px] text-stone-500 tabular-nums mt-0.5">
                    <span>{zone.areaM2} m²</span>
                    {totals.totalPlanned > 0 && (
                      <>
                        <span>•</span>
                        <span className="font-medium text-stone-700">
                          {formatCurrency(totals.totalActual || totals.totalPlanned, currency)}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {zoom === 1 && (
            <p className="sm:hidden text-[10px] text-center text-stone-400 dark:text-stone-500 mt-2">
              Usa il pulsante <strong>+</strong> sopra per zoomare la piantina o tocca una stanza
              qui sotto.
            </p>
          )}
        </div>
      </section>

      {/* Griglia Rapida Stanze e Componenti */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Stanze e Componenti ({dataset.zones.length})
          </h2>
          <span className="text-[11px] text-stone-400 dark:text-stone-500">
            Tocca per dettagli
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
          {dataset.zones.map((zone) => {
            const totals = summarizeZoneTotals(zone.id, dataset.furniture, dataset.renovations);
            const energy = computeZoneEnergy(zone, dataset.config);
            const noteCount = dataset.comments.filter((c) => c.zoneId === zone.id).length;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedZoneId(zone.id)}
                onMouseEnter={() => setHoveredZoneId(zone.id)}
                onMouseLeave={() => setHoveredZoneId(null)}
                className="text-left rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 hover:border-stone-400 dark:hover:border-stone-600 hover:shadow-sm active:scale-[0.99] transition cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: zone.color }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate group-hover:text-amber-800 dark:group-hover:text-amber-400 transition">
                        {zone.name}
                      </h3>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">
                        {zone.category} · {zone.areaM2} m² ·{' '}
                        {zone.shapeType === 'polygon' ? 'Zona' : 'Pin'}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 tabular-nums shrink-0">
                    {formatCurrency(totals.totalActual, currency)}
                  </span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  <span>
                    {totals.furnitureCount} arredi · {totals.renovationCount} lavori · {noteCount}{' '}
                    note
                  </span>
                  {energy.annualKwh > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      ~{Math.round(energy.monthlyKwh)} kWh/mese
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pannello Laterale / Bottom Sheet Dettaglio Stanza */}
      <RoomDetailsDrawer
        zone={selectedZone}
        onClose={() => setSelectedZoneId(null)}
        onEditZone={(z) => setEditingZone(z)}
        onExportZone={onExportZone}
      />

      {/* Modale Crea / Modifica Zona */}
      {(editingZone || draftShape) && (
        <ZoneFormModal
          initialZone={editingZone}
          draftShape={draftShape}
          onSave={async (zone) => {
            await saveZone(zone);
            setSelectedZoneId(zone.id);
          }}
          onDelete={async (id) => {
            await deleteZone(id);
            if (selectedZoneId === id) setSelectedZoneId(null);
          }}
          onClose={() => {
            setEditingZone(null);
            setDraftShape(null);
          }}
        />
      )}

      {/* Modale Cambio Immagine Planimetria */}
      {showImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 sm:p-4 backdrop-blur-xs"
          onClick={() => setShowImageModal(false)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
            </div>

            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
              <div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  Immagine Planimetria
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Carica un render dall’alto oppure inserisci un URL immagine.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="rounded-lg p-2 text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFloorplanImage} className="p-5 sm:p-6 space-y-4 pb-safe">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Carica Render dal Dispositivo (JPG / PNG / WebP)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLocalImageUpload}
                  className="block w-full text-xs text-stone-600 dark:text-stone-300 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-900 dark:file:bg-stone-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white dark:file:text-stone-950 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Oppure URL / Percorso Immagine
                </label>
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="./default-floorplan.png oppure https://..."
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-stone-900 dark:text-stone-100 focus:border-amber-700 focus:outline-none"
                />
              </div>

              {imageUrlInput && (
                <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-white">
                  <img
                    src={imageUrlInput}
                    alt="Anteprima planimetria"
                    className="w-full max-h-44 object-contain"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setImageUrlInput(`${import.meta.env.BASE_URL}default-floorplan.png`)}
                  className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                >
                  Ripristina Predefinita
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImageModal(false)}
                    className="rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-stone-300 cursor-pointer"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    disabled={savingImage}
                    className="rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
                  >
                    {savingImage ? 'Salvataggio...' : 'Salva'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
