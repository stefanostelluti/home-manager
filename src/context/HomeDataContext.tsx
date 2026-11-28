import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { signInWithGoogle, signOutGoogle } from '../services/googleAuth';
import {
  deleteSheetRow,
  fetchAllDataFromSheets,
  initializeSpreadsheetSchema,
  saveConfigToSheet,
  upsertSheetRow,
} from '../services/googleSheets';
import {
  DEFAULT_CONFIG,
  SHEET_TABS,
  commentToRow,
  documentToRow,
  financialToRow,
  furnitureToRow,
  mortgageToRow,
  renovationToRow,
  zoneToRow,
} from '../services/sheetSchema';
import type {
  AppConfig,
  AuthUser,
  ConnectionSettings,
  DocumentItem,
  FinancialEntry,
  FurnitureItem,
  HomeDataset,
  MortgageProfile,
  RenovationLog,
  SyncStatus,
  Zone,
  ZoneComment,
} from '../types/models';

const SETTINGS_STORAGE_KEY = 'domus_connection_settings_v3';
const AUTH_SESSION_STORAGE_KEY = 'domus_auth_session_v1';
const REMEMBERED_USER_KEY = 'domus_remembered_user_v1';
const CACHED_DATASET_KEY = 'domus_cached_dataset_v1';

const DEFAULT_CLIENT_ID =
  '645824898046-n3pek9j8itm29fmjjnm25dlj1b63td05.apps.googleusercontent.com';
const DEFAULT_SPREADSHEET_ID = '1TIu4gXTXtllDF5fG00DlC6zEAbNiNtAzXjSHifOUb-0';
const DEFAULT_ALLOWED_EMAILS = ['stefanostelluti1@gmail.com', 'alice.caputo.ac@gmail.com'];

/** Margine di sicurezza (90s) prima della scadenza reale del token Google */
const TOKEN_EXPIRY_BUFFER_MS = 90_000;

export interface RememberedUser {
  email: string;
  name: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface HomeDataContextValue {
  user: AuthUser | null;
  rememberedUser: RememberedUser | null;
  restoringSession: boolean;
  settings: ConnectionSettings;
  dataset: HomeDataset;
  syncStatus: SyncStatus;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], message: string) => void;
  updateConnectionSettings: (next: ConnectionSettings) => void;
  loginWithGoogle: (useHint?: boolean) => Promise<void>;
  forgetRememberedUser: () => void;
  logout: () => void;
  syncFromSheets: () => Promise<void>;
  initializeSheets: () => Promise<{
    createdTabs: string[];
    initializedHeaders: string[];
    spreadsheetTitle: string;
  }>;
  saveConfig: (config: AppConfig) => Promise<void>;
  saveZone: (zone: Zone) => Promise<void>;
  deleteZone: (zoneId: string) => Promise<void>;
  saveFurniture: (item: FurnitureItem) => Promise<void>;
  deleteFurniture: (id: string) => Promise<void>;
  saveRenovation: (log: RenovationLog) => Promise<void>;
  deleteRenovation: (id: string) => Promise<void>;
  addComment: (comment: ZoneComment) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  saveFinancial: (entry: FinancialEntry) => Promise<void>;
  deleteFinancial: (id: string) => Promise<void>;
  saveMortgage: (mortgage: MortgageProfile) => Promise<void>;
  deleteMortgage: (id: string) => Promise<void>;
  saveDocument: (doc: DocumentItem) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
}

const HomeDataContext = createContext<HomeDataContextValue | null>(null);

function loadInitialSettings(): ConnectionSettings {
  const envEmails = (import.meta.env.VITE_ALLOWED_EMAILS || '')
    .split(',')
    .map((e: string) => e.trim())
    .filter(Boolean);

  const envDefaults: ConnectionSettings = {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID,
    spreadsheetId: import.meta.env.VITE_GOOGLE_SPREADSHEET_ID || DEFAULT_SPREADSHEET_ID,
    allowedEmails: envEmails.length > 0 ? envEmails : DEFAULT_ALLOWED_EMAILS,
  };

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return envDefaults;
    const parsed = JSON.parse(raw) as Partial<ConnectionSettings>;
    return {
      clientId: parsed.clientId ?? envDefaults.clientId,
      spreadsheetId: parsed.spreadsheetId ?? envDefaults.spreadsheetId,
      allowedEmails:
        Array.isArray(parsed.allowedEmails) && parsed.allowedEmails.length > 0
          ? parsed.allowedEmails
          : envDefaults.allowedEmails,
    };
  } catch {
    return envDefaults;
  }
}

function loadValidStoredUser(allowedEmails: string[]): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.accessToken || !parsed?.email || !parsed?.expiresAt) return null;
    const normalized = allowedEmails.map((e) => e.trim().toLowerCase());
    if (!normalized.includes(parsed.email.trim().toLowerCase())) return null;
    if (Date.now() >= parsed.expiresAt - TOKEN_EXPIRY_BUFFER_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function loadRememberedUser(): RememberedUser | null {
  try {
    const raw = localStorage.getItem(REMEMBERED_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RememberedUser;
    if (parsed?.email) return parsed;
    return null;
  } catch {
    return null;
  }
}

function loadCachedDataset(): HomeDataset | null {
  try {
    const raw = localStorage.getItem(CACHED_DATASET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HomeDataset;
    if (parsed?.config && Array.isArray(parsed.zones)) return parsed;
    return null;
  } catch {
    return null;
  }
}

const EMPTY_DATASET: HomeDataset = {
  config: DEFAULT_CONFIG,
  zones: [],
  furniture: [],
  renovations: [],
  comments: [],
  financials: [],
  mortgages: [],
  documents: [],
};

export const HomeDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ConnectionSettings>(loadInitialSettings);
  const [user, setUser] = useState<AuthUser | null>(() =>
    loadValidStoredUser(loadInitialSettings().allowedEmails)
  );
  const [rememberedUser, setRememberedUser] = useState<RememberedUser | null>(loadRememberedUser);
  const [restoringSession, setRestoringSession] = useState<boolean>(false);
  const [dataset, setDataset] = useState<HomeDataset>(() => {
    const validUser = loadValidStoredUser(loadInitialSettings().allowedEmails);
    return validUser ? loadCachedDataset() || EMPTY_DATASET : EMPTY_DATASET;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    state: 'idle',
    lastSyncedAt: null,
    errorMessage: null,
    pendingAction: null,
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const persistSession = useCallback((authUser: AuthUser) => {
    try {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(authUser));
      const rem: RememberedUser = { email: authUser.email, name: authUser.name };
      localStorage.setItem(REMEMBERED_USER_KEY, JSON.stringify(rem));
      setRememberedUser(rem);
    } catch {
      // ignora errori di quota storage
    }
  }, []);

  const persistDatasetCache = useCallback((data: HomeDataset) => {
    try {
      localStorage.setItem(CACHED_DATASET_KEY, JSON.stringify(data));
    } catch {
      // ignora
    }
  }, []);

  const clearExpiredToken = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // ignora
    }
    setUser(null);
  }, []);

  const updateConnectionSettings = useCallback((next: ConnectionSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignora
    }
  }, []);

  /**
   * Restituisce un accessToken valido: se quello attuale è vicino alla scadenza,
   * prova a rinnovarlo silenziosamente prima di chiamare Google Sheets.
   */
  const ensureFreshToken = useCallback(async (): Promise<string> => {
    if (!user) throw new Error('Sessione scaduta. Accedi nuovamente con Google.');
    if (Date.now() < user.expiresAt - TOKEN_EXPIRY_BUFFER_MS) {
      return user.accessToken;
    }

    try {
      const refreshed = await signInWithGoogle(settings.clientId, settings.allowedEmails, {
        prompt: '',
        hint: user.email,
        timeoutMs: 8000,
      });
      setUser(refreshed);
      persistSession(refreshed);
      return refreshed.accessToken;
    } catch {
      clearExpiredToken();
      throw new Error('Sessione Google scaduta (1 ora). Tocca "Continua con Google" per rientrare.');
    }
  }, [user, settings.clientId, settings.allowedEmails, persistSession, clearExpiredToken]);

  const syncFromSheets = useCallback(async () => {
    if (!user) return;

    if (!settings.spreadsheetId.trim()) {
      setSyncStatus({
        state: 'error',
        lastSyncedAt: syncStatus.lastSyncedAt,
        errorMessage:
          'Nessun ID Foglio Google configurato. Vai in Fogli e Impostazioni per inserirlo.',
        pendingAction: null,
      });
      return;
    }

    setSyncStatus((prev) => ({
      ...prev,
      state: 'syncing',
      errorMessage: null,
      pendingAction: 'Recupero dati da Google Sheets...',
    }));

    try {
      const token = await ensureFreshToken();
      const fresh = await fetchAllDataFromSheets(token, settings.spreadsheetId.trim());
      setDataset(fresh);
      persistDatasetCache(fresh);
      setSyncStatus({
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
        pendingAction: null,
      });
      pushToast('success', 'Dati sincronizzati da Google Sheets.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Errore nel recupero dei dati da Google Sheets.';
      if (msg.includes('401') || msg.toLowerCase().includes('authentication')) {
        clearExpiredToken();
      }
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        errorMessage: msg,
        pendingAction: null,
      }));
      pushToast('error', msg);
    }
  }, [
    user,
    settings.spreadsheetId,
    syncStatus.lastSyncedAt,
    ensureFreshToken,
    persistDatasetCache,
    clearExpiredToken,
    pushToast,
  ]);

  // Se al caricamento il token salvato è scaduto ma conosciamo l'utente, proviamo un rinnovo silenzioso (senza bloccare l'UI)
  useEffect(() => {
    if (user || !rememberedUser || !settings.clientId) return;
    let cancelled = false;
    setRestoringSession(true);

    void signInWithGoogle(settings.clientId, settings.allowedEmails, {
      prompt: 'none',
      hint: rememberedUser.email,
      timeoutMs: 3500,
    })
      .then((refreshed) => {
        if (cancelled) return;
        setUser(refreshed);
        persistSession(refreshed);
      })
      .catch(() => {
        // Silenzioso: se il browser/iOS richiede un tap esplicito, l'utente vedrà il pulsante 1-tap
      })
      .finally(() => {
        if (!cancelled) setRestoringSession(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al caricamento: fetch iniziale automatico una volta autenticato
  useEffect(() => {
    if (!user) return;
    if (settings.spreadsheetId.trim()) {
      void syncFromSheets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email, user?.accessToken]);

  const loginWithGoogle = useCallback(
    async (useHint = false) => {
      const hintEmail = useHint ? rememberedUser?.email : undefined;
      const authUser = await signInWithGoogle(settings.clientId, settings.allowedEmails, {
        prompt: useHint && hintEmail ? '' : 'select_account',
        hint: hintEmail,
      });
      setUser(authUser);
      persistSession(authUser);
      pushToast('success', `Accesso effettuato come ${authUser.name}`);
    },
    [settings.clientId, settings.allowedEmails, rememberedUser?.email, persistSession, pushToast]
  );

  const forgetRememberedUser = useCallback(() => {
    try {
      localStorage.removeItem(REMEMBERED_USER_KEY);
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      localStorage.removeItem(CACHED_DATASET_KEY);
    } catch {
      // ignora
    }
    setRememberedUser(null);
  }, []);

  const logout = useCallback(() => {
    signOutGoogle(user);
    try {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      localStorage.removeItem(REMEMBERED_USER_KEY);
      localStorage.removeItem(CACHED_DATASET_KEY);
    } catch {
      // ignora
    }
    setUser(null);
    setRememberedUser(null);
    setDataset(EMPTY_DATASET);
    setSyncStatus({
      state: 'idle',
      lastSyncedAt: null,
      errorMessage: null,
      pendingAction: null,
    });
  }, [user]);

  const initializeSheets = useCallback(async () => {
    if (!user) {
      throw new Error('Utente non autenticato.');
    }
    if (!settings.spreadsheetId.trim()) {
      throw new Error('Inserisci prima un ID Foglio Google valido.');
    }

    setSyncStatus((prev) => ({
      ...prev,
      state: 'saving',
      pendingAction: 'Inizializzazione schema Google Sheets...',
      errorMessage: null,
    }));

    try {
      const token = await ensureFreshToken();
      const result = await initializeSpreadsheetSchema(token, settings.spreadsheetId.trim());
      await saveConfigToSheet(token, settings.spreadsheetId.trim(), dataset.config, user.email);
      setSyncStatus({
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
        pendingAction: null,
      });
      pushToast(
        'success',
        `Schema pronto su "${result.spreadsheetTitle}" (${result.createdTabs.length} fogli creati).`
      );
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Inizializzazione schema non riuscita.';
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        errorMessage: msg,
        pendingAction: null,
      }));
      pushToast('error', msg);
      throw err;
    }
  }, [user, settings.spreadsheetId, dataset.config, ensureFreshToken, pushToast]);

  const executeWrite = useCallback(
    async (
      label: string,
      remoteFn: (token: string, sheetId: string) => Promise<unknown>,
      localUpdater: (prev: HomeDataset) => HomeDataset
    ) => {
      if (!user) throw new Error('Utente non autenticato.');
      if (!settings.spreadsheetId.trim()) {
        throw new Error('Nessun ID Foglio Google configurato.');
      }

      setSyncStatus((prev) => ({
        ...prev,
        state: 'saving',
        pendingAction: label,
        errorMessage: null,
      }));

      try {
        const token = await ensureFreshToken();
        await remoteFn(token, settings.spreadsheetId.trim());
        setDataset((prev) => {
          const next = localUpdater(prev);
          persistDatasetCache(next);
          return next;
        });
        setSyncStatus({
          state: 'synced',
          lastSyncedAt: new Date().toISOString(),
          errorMessage: null,
          pendingAction: null,
        });
        pushToast('success', `${label} — salvato su Google Sheets.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Errore: ${label}`;
        if (msg.includes('401') || msg.toLowerCase().includes('authentication')) {
          clearExpiredToken();
        }
        setSyncStatus((prev) => ({
          ...prev,
          state: 'error',
          errorMessage: msg,
          pendingAction: null,
        }));
        pushToast('error', msg);
        throw err;
      }
    },
    [user, settings.spreadsheetId, ensureFreshToken, persistDatasetCache, clearExpiredToken, pushToast]
  );

  const saveConfig = useCallback(
    (config: AppConfig) =>
      executeWrite(
        'Impostazioni proprietà salvate',
        (token, sid) => saveConfigToSheet(token, sid, config, user?.email || 'utente'),
        (prev) => ({ ...prev, config })
      ),
    [executeWrite, user?.email]
  );

  const saveZone = useCallback(
    (zone: Zone) =>
      executeWrite(
        `Zona "${zone.name}" salvata`,
        (token, sid) => upsertSheetRow(token, sid, SHEET_TABS.ZONES, zone.id, zoneToRow(zone)),
        (prev) => ({
          ...prev,
          zones: prev.zones.some((z) => z.id === zone.id)
            ? prev.zones.map((z) => (z.id === zone.id ? zone : z))
            : [...prev.zones, zone],
        })
      ),
    [executeWrite]
  );

  const deleteZone = useCallback(
    (zoneId: string) =>
      executeWrite(
        'Zona rimossa dalla planimetria',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.ZONES, zoneId),
        (prev) => ({
          ...prev,
          zones: prev.zones.filter((z) => z.id !== zoneId),
        })
      ),
    [executeWrite]
  );

  const saveFurniture = useCallback(
    (item: FurnitureItem) =>
      executeWrite(
        `"${item.name}" salvato`,
        (token, sid) =>
          upsertSheetRow(token, sid, SHEET_TABS.FURNITURE, item.id, furnitureToRow(item)),
        (prev) => ({
          ...prev,
          furniture: prev.furniture.some((f) => f.id === item.id)
            ? prev.furniture.map((f) => (f.id === item.id ? item : f))
            : [...prev.furniture, item],
        })
      ),
    [executeWrite]
  );

  const deleteFurniture = useCallback(
    (id: string) =>
      executeWrite(
        'Elemento di arredo eliminato',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.FURNITURE, id),
        (prev) => ({
          ...prev,
          furniture: prev.furniture.filter((f) => f.id !== id),
        })
      ),
    [executeWrite]
  );

  const saveRenovation = useCallback(
    (log: RenovationLog) =>
      executeWrite(
        `Intervento "${log.title}" salvato`,
        (token, sid) =>
          upsertSheetRow(token, sid, SHEET_TABS.RENOVATIONS, log.id, renovationToRow(log)),
        (prev) => ({
          ...prev,
          renovations: prev.renovations.some((r) => r.id === log.id)
            ? prev.renovations.map((r) => (r.id === log.id ? log : r))
            : [...prev.renovations, log],
        })
      ),
    [executeWrite]
  );

  const deleteRenovation = useCallback(
    (id: string) =>
      executeWrite(
        'Intervento di ristrutturazione eliminato',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.RENOVATIONS, id),
        (prev) => ({
          ...prev,
          renovations: prev.renovations.filter((r) => r.id !== id),
        })
      ),
    [executeWrite]
  );

  const addComment = useCallback(
    (comment: ZoneComment) =>
      executeWrite(
        'Nota pubblicata',
        (token, sid) =>
          upsertSheetRow(token, sid, SHEET_TABS.COMMENTS, comment.id, commentToRow(comment)),
        (prev) => ({
          ...prev,
          comments: [...prev.comments, comment],
        })
      ),
    [executeWrite]
  );

  const deleteComment = useCallback(
    (id: string) =>
      executeWrite(
        'Nota eliminata',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.COMMENTS, id),
        (prev) => ({
          ...prev,
          comments: prev.comments.filter((c) => c.id !== id),
        })
      ),
    [executeWrite]
  );

  const saveFinancial = useCallback(
    (entry: FinancialEntry) =>
      executeWrite(
        `Voce "${entry.title}" salvata`,
        (token, sid) =>
          upsertSheetRow(token, sid, SHEET_TABS.FINANCIALS, entry.id, financialToRow(entry)),
        (prev) => ({
          ...prev,
          financials: prev.financials.some((f) => f.id === entry.id)
            ? prev.financials.map((f) => (f.id === entry.id ? entry : f))
            : [...prev.financials, entry],
        })
      ),
    [executeWrite]
  );

  const deleteFinancial = useCallback(
    (id: string) =>
      executeWrite(
        'Voce finanziaria eliminata',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.FINANCIALS, id),
        (prev) => ({
          ...prev,
          financials: prev.financials.filter((f) => f.id !== id),
        })
      ),
    [executeWrite]
  );

  const saveMortgage = useCallback(
    (mortgage: MortgageProfile) =>
      executeWrite(
        `Mutuo "${mortgage.lender}" salvato`,
        (token, sid) =>
          upsertSheetRow(token, sid, SHEET_TABS.MORTGAGE, mortgage.id, mortgageToRow(mortgage)),
        (prev) => ({
          ...prev,
          mortgages: prev.mortgages.some((m) => m.id === mortgage.id)
            ? prev.mortgages.map((m) => (m.id === mortgage.id ? mortgage : m))
            : [...prev.mortgages, mortgage],
        })
      ),
    [executeWrite]
  );

  const deleteMortgage = useCallback(
    (id: string) =>
      executeWrite(
        'Profilo mutuo eliminato',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.MORTGAGE, id),
        (prev) => ({
          ...prev,
          mortgages: prev.mortgages.filter((m) => m.id !== id),
        })
      ),
    [executeWrite]
  );

  const saveDocument = useCallback(
    (doc: DocumentItem) =>
      executeWrite(
        `Documento "${doc.title}" salvato`,
        (token, sid) => upsertSheetRow(token, sid, SHEET_TABS.DOCUMENTS, doc.id, documentToRow(doc)),
        (prev) => ({
          ...prev,
          documents: prev.documents.some((d) => d.id === doc.id)
            ? prev.documents.map((d) => (d.id === doc.id ? doc : d))
            : [...prev.documents, doc],
        })
      ),
    [executeWrite]
  );

  const deleteDocument = useCallback(
    (id: string) =>
      executeWrite(
        'Collegamento documento eliminato',
        (token, sid) => deleteSheetRow(token, sid, SHEET_TABS.DOCUMENTS, id),
        (prev) => ({
          ...prev,
          documents: prev.documents.filter((d) => d.id !== id),
        })
      ),
    [executeWrite]
  );

  return (
    <HomeDataContext.Provider
      value={{
        user,
        rememberedUser,
        restoringSession,
        settings,
        dataset,
        syncStatus,
        toasts,
        dismissToast,
        pushToast,
        updateConnectionSettings,
        loginWithGoogle,
        forgetRememberedUser,
        logout,
        syncFromSheets,
        initializeSheets,
        saveConfig,
        saveZone,
        deleteZone,
        saveFurniture,
        deleteFurniture,
        saveRenovation,
        deleteRenovation,
        addComment,
        deleteComment,
        saveFinancial,
        deleteFinancial,
        saveMortgage,
        deleteMortgage,
        saveDocument,
        deleteDocument,
      }}
    >
      {children}
    </HomeDataContext.Provider>
  );
};

export function useHomeData(): HomeDataContextValue {
  const ctx = useContext(HomeDataContext);
  if (!ctx) throw new Error('useHomeData deve essere usato dentro HomeDataProvider');
  return ctx;
}
