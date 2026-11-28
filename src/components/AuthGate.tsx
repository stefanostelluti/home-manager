import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  KeyRound,
  Lock,
  Play,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import { useHomeData } from '../context/HomeDataContext';
import { UnauthorizedEmailError } from '../services/googleAuth';

export const AuthGate: React.FC = () => {
  const { settings, updateConnectionSettings, loginWithGoogle, enterDemoMode } = useHomeData();
  const [showConfig, setShowConfig] = useState(
    !settings.clientId || !settings.spreadsheetId || settings.allowedEmails.length === 0
  );
  const [clientId, setClientId] = useState(settings.clientId);
  const [spreadsheetId, setSpreadsheetId] = useState(settings.spreadsheetId);
  const [emailsInput, setEmailsInput] = useState(settings.allowedEmails.join(', '));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ title: string; detail: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedEmails = emailsInput
      .split(/[,\n]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    updateConnectionSettings({
      clientId: clientId.trim(),
      spreadsheetId: spreadsheetId.trim(),
      allowedEmails: parsedEmails,
    });
    setSavedNotice(true);
    setError(null);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    const parsedEmails = emailsInput
      .split(/[,\n]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    updateConnectionSettings({
      clientId: clientId.trim(),
      spreadsheetId: spreadsheetId.trim(),
      allowedEmails: parsedEmails,
    });

    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      if (err instanceof UnauthorizedEmailError) {
        setError({
          title: 'Account Google non autorizzato',
          detail: err.message,
        });
      } else {
        setError({
          title: 'Accesso non riuscito',
          detail: err instanceof Error ? err.message : 'Errore imprevisto durante l’autenticazione.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Card vetrina sinistra */}
        <div className="lg:col-span-6 rounded-3xl bg-stone-900 text-stone-100 p-8 flex flex-col justify-between relative overflow-hidden shadow-xl">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
              <Home className="w-3.5 h-3.5" />
              Gestionale Casa a Costo Zero
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl mt-5 leading-[1.1] tracking-tight text-white">
              Domus
            </h1>
            <p className="mt-3 text-stone-300 text-sm sm:text-base leading-relaxed max-w-md">
              Planimetria interattiva della tua casa, arredi e rateizzazioni, registro
              ristrutturazioni, piano di ammortamento mutuo ed esportazioni pronte per l’AI — tutto
              salvato sul tuo Foglio Google privato.
            </p>
          </div>

          <div className="relative z-10 mt-6 rounded-2xl overflow-hidden border border-white/15 bg-white shadow-lg">
            <img
              src={`${import.meta.env.BASE_URL}default-floorplan.png`}
              alt="Planimetria architettonica dall’alto della casa"
              className="w-full h-44 sm:h-52 object-contain bg-white"
            />
          </div>

          <div className="relative z-10 mt-6 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white/8 p-3 border border-white/10">
              <Lock className="w-4 h-4 text-amber-300 mb-1.5" />
              <div className="font-semibold text-white">Whitelist Email</div>
              <div className="text-stone-400 mt-0.5">Solo 2 comproprietari</div>
            </div>
            <div className="rounded-xl bg-white/8 p-3 border border-white/10">
              <Table2 className="w-4 h-4 text-emerald-300 mb-1.5" />
              <div className="font-semibold text-white">Database Sheets</div>
              <div className="text-stone-400 mt-0.5">0 € di infrastruttura</div>
            </div>
            <div className="rounded-xl bg-white/8 p-3 border border-white/10">
              <ShieldCheck className="w-4 h-4 text-sky-300 mb-1.5" />
              <div className="font-semibold text-white">Sync Manuale</div>
              <div className="text-stone-400 mt-0.5">Salvataggi espliciti</div>
            </div>
          </div>
        </div>

        {/* Card accesso e configurazione destra */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-stone-200/90 p-7 sm:p-9 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900 tracking-tight">
              Accedi alla tua casa
            </h2>
            <p className="text-sm text-stone-500 mt-1.5">
              Collega il tuo account Google autorizzato per sincronizzare il foglio condiviso,
              oppure prova subito l’app in Modalità Demo.
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-red-900">{error.title}</div>
                  <p className="text-xs text-red-700 mt-0.5 leading-relaxed">{error.detail}</p>
                </div>
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 rounded-xl bg-stone-900 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                </svg>
                {loading ? 'Verifica account Google in corso...' : 'Accedi con Google OAuth 2.0'}
              </button>

              <button
                type="button"
                onClick={enterDemoMode}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-5 py-3 text-sm font-medium text-stone-800 hover:bg-stone-100 transition cursor-pointer"
              >
                <Play className="w-4 h-4 text-amber-700" />
                Esplora Modalità Demo Interattiva (Con la tua Planimetria)
              </button>
            </div>

            {/* Configurazione Google OAuth & Spreadsheet */}
            <div className="mt-6 border-t border-stone-200 pt-5">
              <button
                type="button"
                onClick={() => setShowConfig((v) => !v)}
                className="w-full flex items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  Configurazione Google OAuth e Foglio Google
                </span>
                {showConfig ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showConfig && (
                <form onSubmit={handleSaveConfig} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Client ID Web Google OAuth 2.0
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="123456789-abc...apps.googleusercontent.com"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      ID Foglio Google (Spreadsheet ID)
                    </label>
                    <input
                      type="text"
                      value={spreadsheetId}
                      onChange={(e) => setSpreadsheetId(e.target.value)}
                      placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Whitelist Email Comproprietari (separate da virgola)
                    </label>
                    <input
                      type="text"
                      value={emailsInput}
                      onChange={(e) => setEmailsInput(e.target.value)}
                      placeholder="proprietario1@gmail.com, proprietario2@gmail.com"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/15"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="submit"
                      className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 transition cursor-pointer"
                    >
                      Salva Connessione
                    </button>
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Salvato in locale
                      </span>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>

          <p className="mt-6 text-[11px] text-stone-400 leading-relaxed">
            Nessun server esterno. I token OAuth restano solo in memoria nella scheda del browser e
            tutte le letture e scritture comunicano direttamente con il tuo Foglio Google tramite
            Google Sheets API v4.
          </p>
        </div>
      </div>
    </div>
  );
};
