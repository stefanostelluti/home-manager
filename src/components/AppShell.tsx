import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Landmark,
  LogOut,
  Map,
  Moon,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useHomeData } from '../context/HomeDataContext';
import { useTheme } from '../context/ThemeContext';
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
  { id: 'settings', label: 'Fogli e Impostazioni', shortLabel: 'Imposta', icon: Settings },
];

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Non sincronizzato';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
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
  const { isDark, toggleTheme } = useTheme();

  const isBusy = syncStatus.state === 'syncing' || syncStatus.state === 'saving';

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[#F8F7F4] dark:bg-[#0F0E0D] text-stone-900 dark:text-stone-100 transition-colors">
      {/* Barra laterale Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#1B1917] border-r border-stone-200/90 dark:border-stone-800 z-30">
        <div className="px-6 py-5 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 overflow-hidden flex items-center justify-center shadow-xs p-0.5 shrink-0">
              <img
                src={`${import.meta.env.BASE_URL}icon-192.png`}
                alt="Domus"
                className="w-full h-full object-contain dark:invert dark:mix-blend-screen"
              />
            </div>
            <div className="min-w-0">
              <div className="font-editorial text-xl font-semibold leading-tight text-stone-900 dark:text-stone-100 truncate">
                {dataset.config.propertyName}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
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
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/80 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active
                      ? 'text-amber-300 dark:text-amber-700'
                      : 'text-stone-400 dark:text-stone-500'
                  }`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-100 dark:border-stone-800 space-y-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-stone-500" />
              )}
              {isDark ? 'Modalità Chiara' : 'Modalità Scura'}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-stone-400">
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGlobalExport}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            Esporta Tutto per AI
          </button>

          {user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 dark:bg-stone-900/70 px-3 py-2 border border-stone-200/70 dark:border-stone-800">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">
                  {user.name}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Disconnetti"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 hover:text-stone-800 dark:hover:text-stone-100 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Area Contenuto Principale */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-dvh pb-24 lg:pb-0">
        {/* Intestazione compatta Mobile + Desktop */}
        <header className="sticky top-0 z-20 bg-[#F8F7F4]/92 dark:bg-[#0F0E0D]/92 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/90 px-3.5 sm:px-6 py-2.5 sm:py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            {/* Intestazione Mobile compatta */}
            <div className="flex items-center gap-2.5 lg:hidden min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 overflow-hidden flex items-center justify-center p-0.5 shrink-0">
                <img
                  src={`${import.meta.env.BASE_URL}icon-192.png`}
                  alt="Domus"
                  className="w-full h-full object-contain dark:invert dark:mix-blend-screen"
                />
              </div>
              <div className="min-w-0">
                <div className="font-editorial text-base font-bold leading-tight text-stone-900 dark:text-stone-100 truncate">
                  {dataset.config.propertyName}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-stone-400">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      syncStatus.state === 'error'
                        ? 'bg-red-500'
                        : isBusy
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="truncate tabular-nums">
                    {isBusy ? 'Sync...' : formatSyncTime(syncStatus.lastSyncedAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Badge Stato Sync Desktop */}
            <div className="hidden lg:flex items-center gap-2.5 text-xs">
              {syncStatus.state === 'error' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 dark:bg-red-950/70 px-3 py-1 font-medium text-red-800 dark:text-red-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Errore di sincronizzazione
                </span>
              ) : isBusy ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-500/15 px-3 py-1 font-medium text-amber-900 dark:text-amber-300">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  {syncStatus.pendingAction || 'Sincronizzazione...'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 dark:bg-emerald-500/15 px-3 py-1 font-medium text-emerald-900 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Google Sheets Connesso
                </span>
              )}
              <span className="text-stone-400 dark:text-stone-600">•</span>
              <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                Ultimo sync: {formatSyncTime(syncStatus.lastSyncedAt)}
              </span>
            </div>

            {/* Azioni Destra (Touch-friendly su mobile) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Modalità chiara' : 'Modalità scura'}
                className="lg:hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1917] p-2 text-stone-600 dark:text-amber-300 active:scale-95 transition cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onOpenGlobalExport}
                aria-label="Esporta per AI"
                className="lg:hidden rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-2 text-amber-800 dark:text-amber-300 active:scale-95 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void syncFromSheets()}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-300 dark:border-stone-700 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-200 shadow-2xs hover:bg-stone-50 dark:hover:bg-stone-800 active:scale-[0.97] transition disabled:opacity-60 cursor-pointer"
                title="Scarica esplicitamente gli ultimi dati da Google Sheets"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    isBusy
                      ? 'animate-spin text-amber-700 dark:text-amber-400'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                />
                <span className="hidden sm:inline">Sincronizza / Aggiorna</span>
                <span className="sm:hidden">Sync</span>
              </button>

              <button
                type="button"
                onClick={logout}
                className="lg:hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1917] p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 active:scale-95 transition cursor-pointer"
                aria-label="Disconnetti"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {syncStatus.errorMessage && (
            <div className="max-w-7xl mx-auto mt-2 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 px-3.5 py-2 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{syncStatus.errorMessage}</span>
            </div>
          )}
        </header>

        <main className="flex-1 px-3.5 sm:px-6 py-4 sm:py-5 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Barra di navigazione inferiore Mobile (Native-like + Safe Area iOS) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1B1917]/95 backdrop-blur-lg border-t border-stone-200/90 dark:border-stone-800 px-2 pt-1.5 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)]">
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-2xl py-2 min-h-[50px] text-[10px] font-semibold transition active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 shadow-xs'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] mb-1 ${
                    active ? 'text-amber-300 dark:text-amber-700' : ''
                  }`}
                />
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notifiche Toast */}
      <div className="fixed bottom-24 lg:bottom-5 right-3.5 sm:right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-1.75rem)] sm:w-auto pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-medium shadow-xl border ${
              toast.type === 'success'
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 border-stone-800 dark:border-stone-200'
                : toast.type === 'error'
                ? 'bg-red-900 text-white border-red-800'
                : 'bg-white dark:bg-[#1B1917] text-stone-800 dark:text-stone-100 border-stone-200 dark:border-stone-700'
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
