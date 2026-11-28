import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Save,
  Settings2,
  Table2,
  Wand2,
} from 'lucide-react';
import { useHomeData } from '../../context/HomeDataContext';
import { SHEET_HEADERS } from '../../services/sheetSchema';

export const SettingsModule: React.FC = () => {
  const {
    settings,
    dataset,
    updateConnectionSettings,
    saveConfig,
    initializeSheets,
    pushToast,
  } = useHomeData();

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
        propertyName: propertyName.trim() || 'Casa Mia',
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
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
          Google Sheets e Impostazioni Casa
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Configura i parametri domestici, la whitelist OAuth e verifica la struttura del Foglio
          Google.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Impostazioni Proprietà ed Energia */}
        <form
          onSubmit={handleSaveProperty}
          className="rounded-2xl bg-white border border-stone-200/90 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Settings2 className="w-4 h-4 text-amber-700" />
            Parametri Casa e Consumi Energetici
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Nome della Casa
              </label>
              <input
                type="text"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Nome Comproprietario A
              </label>
              <input
                type="text"
                value={coOwnerA}
                onChange={(e) => setCoOwnerA(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Nome Comproprietario B
              </label>
              <input
                type="text"
                value={coOwnerB}
                onChange={(e) => setCoOwnerB(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Valuta</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CHF">CHF</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Tariffa Elettrica ({currency}/kWh)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={energyRate}
                onChange={(e) => setEnergyRate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Consumo Base Domestico (kWh / m² / anno)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={baselineKwh}
                onChange={(e) => setBaselineKwh(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
              />
              <p className="text-[11px] text-stone-400 mt-1">
                Media per un’abitazione moderna: 35–55 kWh/m²/anno in base a classe energetica e
                pompa di calore.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-stone-100">
            <button
              type="submit"
              disabled={savingProp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProp ? 'Salvataggio...' : 'Salva Impostazioni Casa'}
            </button>
          </div>
        </form>

        {/* Connettore Google OAuth e Sheets */}
        <div className="rounded-2xl bg-white border border-stone-200/90 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <KeyRound className="w-4 h-4 text-amber-700" />
            Connettore Google OAuth 2.0 e Google Sheets
          </div>

          <form onSubmit={handleSaveConnection} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Client ID Web Google OAuth
              </label>
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                ID Foglio Google (Spreadsheet ID)
              </label>
              <input
                type="text"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Whitelist Email Autorizzate
              </label>
              <input
                type="text"
                value={emails}
                onChange={(e) => setEmails(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer"
            >
              Salva Dati di Connessione
            </button>
          </form>

          <div className="pt-3 border-t border-stone-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-700" />
                  Verifica Schema Google Sheets
                </div>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Crea eventuali schede o intestazioni mancanti senza toccare i dati già presenti.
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
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                <span>{initResult}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Schema Google Sheets di riferimento */}
      <section className="rounded-2xl bg-white border border-stone-200/90 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 bg-stone-50/70 flex items-center gap-2">
          <Table2 className="w-4 h-4 text-amber-700" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Schema Database Google Sheets (8 Schede)
          </h2>
        </div>
        <div className="divide-y divide-stone-100">
          {Object.entries(SHEET_HEADERS).map(([tabName, headers]) => (
            <div
              key={tabName}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
            >
              <div className="sm:w-36 shrink-0">
                <span className="inline-block rounded-lg bg-stone-900 text-amber-300 px-2.5 py-1 text-xs font-mono font-semibold">
                  {tabName}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {headers.map((col) => (
                  <code
                    key={col}
                    className="rounded-md bg-stone-100 border border-stone-200/80 px-2 py-0.5 text-[11px] text-stone-700"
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
