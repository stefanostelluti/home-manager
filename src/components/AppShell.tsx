import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Home,
  Landmark,
  LogOut,
  Map,
  RefreshCw,
  Settings,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { useHomeData } from '../context/HomeDataContext';
import type { ActiveTab } from '../types/models';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenGlobalExport: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'floorplan', label: 'Planimetria Interattiva', shortLabel: 'Piantina', icon: Map },
  { id: 'financials', label: 'Finanze e Spese', shortLabel: 'Finanze', icon: Wallet },
  { id: 'mortgage', label: 'Mutuo e Rate', shortLabel: 'Mutuo', icon: Landmark },
  { id: 'documents', label: 'Archivio Documenti', shortLabel: 'Documenti', icon: FolderOpen },
  { id: 'settings', label: 'Fogli e Impostazioni', shortLabel: 'Impostazioni', icon: Settings },
];

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Non ancora sincronizzato';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return 'Sincronizzato';
  }
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenGlobalExport,
  children,
}) => {
  const { user, dataset, syncStatus, syncFromSheets, logout, toasts, dismissToast } = useHomeData();

  const isBusy = syncStatus.state === 'syncing' || syncStatus.state === 'saving';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F7F4] text-stone-900">
      {/* Barra laterale Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-stone-200/90 z-30">
        <div className="px-6 py-5 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-stone-900 text-amber-300 flex items-center justify-center shadow-xs">
              <Home className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-editorial text-xl font-semibold leading-tight text-stone-900 truncate">
                {dataset.config.propertyName}
              </div>
              <div className="text-[11px] text-stone-500 truncate">
                {dataset.config.coOwnerAName} &amp; {dataset.config.coOwnerBName}
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3.5 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-stone-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-100 space-y-3">
          <button
            type="button"
            onClick={onOpenGlobalExport}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100/80 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Esporta Tutto per AI
          </button>

          {user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2 border border-stone-200/70">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-stone-800 truncate">{user.name}</div>
                <div className="text-[11px] text-stone-500 truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Disconnetti"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200/70 hover:text-stone-800 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Area Contenuto Principale */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Intestazione con stato sincronizzazione manuale */}
        <header className="sticky top-0 z-20 bg-[#F8F7F4]/90 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-6 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Intestazione Mobile */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-stone-900 text-amber-300 flex items-center justify-center">
                <Home className="w-4 h-4" />
              </div>
              <div>
                <div className="font-editorial text-lg font-semibold leading-none text-stone-900">
                  {dataset.config.propertyName}
                </div>
                <div className="text-[11px] text-stone-500">
                  {user?.isDemo ? 'Modalità Demo' : 'Google Sheets connesso'}
                </div>
              </div>
            </div>

            {/* Badge Stato Sync */}
            <div className="hidden lg:flex items-center gap-2.5 text-xs">
              {syncStatus.state === 'error' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 font-medium text-red-800">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Errore di sincronizzazione
                </span>
              ) : isBusy ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-900">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  {syncStatus.pendingAction || 'Sincronizzazione...'}
                </span>
              ) : user?.isDemo ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 font-medium text-amber-900">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                  Modalità Demo (Salvataggio Locale)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1 font-medium text-emerald-900">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  Google Sheets Connesso
                </span>
              )}
              <span className="text-stone-400">•</span>
              <span className="text-stone-500 tabular-nums">
                Ultimo sync: {formatSyncTime(syncStatus.lastSyncedAt)}
              </span>
            </div>

            {/* Azioni Destra */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onOpenGlobalExport}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Esporta AI
              </button>

              <button
                type="button"
                onClick={() => void syncFromSheets()}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-800 shadow-2xs hover:bg-stone-50 active:scale-[0.98] transition disabled:opacity-60 cursor-pointer"
                title="Scarica esplicitamente gli ultimi dati da Google Sheets"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin text-amber-700' : 'text-stone-600'}`}
                />
                Sincronizza / Aggiorna
              </button>

              <button
                type="button"
                onClick={logout}
                className="lg:hidden rounded-xl border border-stone-200 bg-white p-2 text-stone-500 hover:text-stone-900 cursor-pointer"
                aria-label="Disconnetti"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {syncStatus.errorMessage && (
            <div className="max-w-7xl mx-auto mt-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{syncStatus.errorMessage}</span>
            </div>
          )}
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Barra di navigazione inferiore Mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-medium transition cursor-pointer ${
                  active ? 'bg-stone-900 text-white' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-amber-300' : ''}`} />
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notifiche Toast */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-auto pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-medium shadow-lg border ${
              toast.type === 'success'
                ? 'bg-stone-900 text-white border-stone-800'
                : toast.type === 'error'
                ? 'bg-red-900 text-white border-red-800'
                : 'bg-white text-stone-800 border-stone-200'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
