import React, { useState } from 'react';
import { AlertTriangle, Moon, RefreshCw, Sun } from 'lucide-react';
import { useHomeData } from '../context/HomeDataContext';
import { useTheme } from '../context/ThemeContext';
import { UnauthorizedEmailError } from '../services/googleAuth';

export const AuthGate: React.FC = () => {
  const { loginWithGoogle, rememberedUser, restoringSession, forgetRememberedUser } = useHomeData();
  const { isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ title: string; detail: string } | null>(null);

  const handleGoogleSignIn = async (useHint: boolean) => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle(useHint);
    } catch (err) {
      if (err instanceof UnauthorizedEmailError) {
        setError({
          title: 'Account non autorizzato',
          detail: 'Questo account Google non ha i permessi per accedere all’applicazione.',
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
    <div className="min-h-dvh bg-[#F8F7F4] dark:bg-[#0F0E0D] px-4 py-10 flex items-center justify-center relative transition-colors">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Passa a modalità chiara' : 'Passa a modalità scura'}
        className="fixed top-4 right-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1917] p-2.5 text-stone-600 dark:text-amber-300 shadow-xs hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200/90 dark:border-stone-800 p-8 sm:p-10 shadow-sm text-center">
        <div className="w-16 h-16 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-700 overflow-hidden flex items-center justify-center mx-auto shadow-xs p-1">
          <img
            src={`${import.meta.env.BASE_URL}icon-192.png`}
            alt="Domus"
            className="w-full h-full object-contain dark:invert dark:mix-blend-screen"
          />
        </div>

        <h1 className="font-editorial text-3xl font-bold text-stone-900 dark:text-stone-100 tracking-tight mt-5">
          Domus
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5">
          {restoringSession
            ? 'Ripristino sessione in corso...'
            : rememberedUser
            ? `Bentornato, ${rememberedUser.name}`
            : 'Accesso riservato'}
        </p>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 p-3.5 text-left flex gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-red-900 dark:text-red-200">
                {error.title}
              </div>
              <p className="text-[11px] text-red-700 dark:text-red-300 mt-0.5 leading-relaxed">
                {error.detail}
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleGoogleSignIn(Boolean(rememberedUser))}
          disabled={loading || restoringSession}
          className="mt-8 w-full flex items-center justify-center gap-3 rounded-xl bg-stone-900 dark:bg-stone-100 px-5 py-3.5 text-sm font-semibold text-white dark:text-stone-950 shadow-sm hover:bg-stone-800 dark:hover:bg-white active:scale-[0.98] transition disabled:opacity-60 cursor-pointer"
        >
          {restoringSession || loading ? (
            <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          )}
          {restoringSession
            ? 'Riconnessione...'
            : loading
            ? 'Accesso in corso...'
            : rememberedUser
            ? 'Continua con Google'
            : 'Accedi con Google'}
        </button>

        {rememberedUser && !restoringSession && (
          <button
            type="button"
            onClick={forgetRememberedUser}
            className="mt-3 text-[11px] text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition cursor-pointer"
          >
            Usa un altro account
          </button>
        )}
      </div>
    </div>
  );
};
