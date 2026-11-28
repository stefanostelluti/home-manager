import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Moon,
  Save,
  Settings2,
  Sun,
  Table2,
  Wand2,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import { useTheme } from '../../context/ThemeContext';
import { SHEET_HEADERS } from '../../services/sheetSchema';

const INPUT_CLASS =
  'w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2.5 sm:py-2 text-base sm:text-xs text-stone-900 dark:text-stone-100 focus:border-amber-700 dark:focus:border-amber-500 focus:outline-none';

export const SettingsModule: React.FC = () => {
  const {
    settings,
    dataset,
    updateConnectionSettings,
    saveConfig,
    initializeSheets,
    pushToast,
  } = useHomeData();
  const { isDark, setTheme } = useTheme();

  const [propertyName, setPropertyName] = useState(dataset.config.propertyName);
  const [coOwnerA, setCoOwnerA] = useState(dataset.config.coOwnerAName);
  const [coOwnerB, setCoOwnerB] = useState(dataset.config.coOwnerBName);
  const [currency, setCurrency] = useState(dataset.config.currency);
  const [energyRate, setEnergyRate] = useState(String(dataset.config.energyRateKwhEur));
  const [baselineKwh, setBaselineKwh] = useState(String(dataset.config.baselineKwhPerM2Year));
  const [savingProp, setSavingProp] = useState(false);

  const [clientId, setClientId] = useState(settings.clientId);
  const [spreadsheetId, setSpreadsheetId] = useState(settings.spreadsheetId);
  const [emails, setEmails] = useState(settings.allowedEmails.join(', '));
  const [initLoading, setInitLoading] = useState(false);
  const [initResult, setInitResult] = useState<string | null>(null);

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProp(true);
    try {
      await saveConfig({
        ...dataset.config,
        propertyName: propertyName.trim() || 'Domus',
        coOwnerAName: coOwnerA.trim() || 'Comproprietario A',
        coOwnerBName: coOwnerB.trim() || 'Comproprietario B',
        currency: currency.trim().toUpperCase() || 'EUR',
        energyRateKwhEur: Math.max(0, Number(energyRate) || 0.28),
        baselineKwhPerM2Year: Math.max(0, Number(baselineKwh) || 42),
      });
    } finally {
      setSavingProp(false);
    }
  };

  const handleSaveConnection = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedEmails = emails
      .split(/[,\n]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    updateConnectionSettings({
      clientId: clientId.trim(),
      spreadsheetId: spreadsheetId.trim(),
      allowedEmails: parsedEmails,
    });
    pushToast('success', 'Impostazioni di connessione salvate in locale.');
  };

  const handleInitializeSchema = async () => {
    setInitLoading(true);
    setInitResult(null);
    try {
      const res = await initializeSheets();
      setInitResult(
        `Verificato "${res.spreadsheetTitle}". Creati ${res.createdTabs.length} nuovi fogli, intestazioni scritte su ${res.initializedHeaders.length} fogli.`
      );
    } catch (err) {
      setInitResult(err instanceof Error ? err.message : 'Inizializzazione non riuscita.');
    } finally {
      setInitLoading(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 tracking-tight">
          Google Sheets e Impostazioni
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
          Tema interfaccia, parametri domestici e connessione al Foglio Google.
        </p>
      </div>

      {/* Selettore Tema Chiaro / Scuro */}
      <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Aspetto dell’Applicazione
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Scegli tra modalità chiara o scura (salvata su questo dispositivo).
          </p>
        </div>
        <div className="grid grid-cols-2 sm:inline-flex rounded-xl bg-stone-100 dark:bg-stone-900 p-1 gap-1">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              !isDark
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-600" />
            Chiaro
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'bg-stone-800 text-stone-100 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-amber-400" />
            Scuro
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Impostazioni Proprietà ed Energia */}
        <form
          onSubmit={handleSaveProperty}
          className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
            <Settings2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            Parametri Casa e Consumi Energetici
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Nome della Casa
              </label>
              <input
                type="text"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Nome Comproprietario A
              </label>
              <input
                type="text"
                value={coOwnerA}
                onChange={(e) => setCoOwnerA(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Nome Comproprietario B
              </label>
              <input
                type="text"
                value={coOwnerB}
                onChange={(e) => setCoOwnerB(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Valuta
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CHF">CHF</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Tariffa ({currency}/kWh)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={energyRate}
                onChange={(e) => setEnergyRate(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Consumo Base Domestico (kWh / m² / anno)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={baselineKwh}
                onChange={(e) => setBaselineKwh(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-stone-100 dark:border-stone-800">
            <button
              type="submit"
              disabled={savingProp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProp ? 'Salvataggio...' : 'Salva Impostazioni'}
            </button>
          </div>
        </form>

        {/* Connettore Google OAuth e Sheets */}
        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
            <KeyRound className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            Connettore Google OAuth 2.0 e Google Sheets
          </div>

          <form onSubmit={handleSaveConnection} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Client ID Web Google OAuth
              </label>
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                ID Foglio Google (Spreadsheet ID)
              </label>
              <input
                type="text"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Whitelist Email Autorizzate
              </label>
              <input
                type="text"
                value={emails}
                onChange={(e) => setEmails(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Salva Dati di Connessione
            </button>
          </form>

          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Verifica Schema Google Sheets
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Crea eventuali schede mancanti senza toccare i dati esistenti.
                </p>
              </div>
              <button
                type="button"
                onClick={handleInitializeSchema}
                disabled={initLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                {initLoading ? 'Verifica...' : 'Inizializza Fogli'}
              </button>
            </div>
            {initResult && (
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>{initResult}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Schema Google Sheets di riferimento */}
      <section className="rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 flex items-center gap-2">
          <Table2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
            Schema Database Google Sheets (8 Schede)
          </h2>
        </div>
        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          {Object.entries(SHEET_HEADERS).map(([tabName, headers]) => (
            <div
              key={tabName}
              className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
            >
              <div className="sm:w-36 shrink-0">
                <span className="inline-block rounded-lg bg-stone-900 dark:bg-stone-800 text-amber-300 px-2.5 py-1 text-xs font-mono font-semibold">
                  {tabName}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {headers.map((col) => (
                  <code
                    key={col}
                    className="rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-700 px-2 py-0.5 text-[11px] text-stone-700 dark:text-stone-300"
                  >
                    {col}
                  </code>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
