import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_DATASET } from '../data/demoData';
import { signInWithGoogle, signOutGoogle } from '../services/googleAuth';
import {
  deleteSheetRow,
  fetchAllDataFromSheets,
  initializeSpreadsheetSchema,
  saveConfigToSheet,
  seedInitialDatasetToSheets,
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
const DEMO_DATA_STORAGE_KEY = 'domus_demo_dataset_v4_solaro';

const DEFAULT_CLIENT_ID =
  '645824898046-n3pek9j8itm29fmjjnm25dlj1b63td05.apps.googleusercontent.com';
const DEFAULT_SPREADSHEET_ID = '1TIu4gXTXtllDF5fG00DlC6zEAbNiNtAzXjSHifOUb-0';
const DEFAULT_ALLOWED_EMAILS = ['stefanostelluti1@gmail.com', 'alice.caputo.ac@gmail.com'];

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface HomeDataContextValue {
  user: AuthUser | null;
  settings: ConnectionSettings;
  dataset: HomeDataset;
  syncStatus: SyncStatus;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], message: string) => void;
  updateConnectionSettings: (next: ConnectionSettings) => void;
  loginWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  logout: () => void;
  syncFromSheets: () => Promise<void>;
  initializeSheets: () => Promise<{
    createdTabs: string[];
    initializedHeaders: string[];
    spreadsheetTitle: string;
  }>;
  seedInitialData: () => Promise<{
    populatedTabs: string[];
    skippedTabs: string[];
  }>;
  resetDemoData: () => void;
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

function loadDemoDataset(): HomeDataset {
  try {
    const raw = localStorage.getItem(DEMO_DATA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HomeDataset;
      if (parsed && parsed.config && Array.isArray(parsed.zones)) {
        return parsed;
      }
    }
  } catch {
    // fallback al dataset demo predefinito
  }
  return DEMO_DATASET;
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dataset, setDataset] = useState<HomeDataset>(EMPTY_DATASET);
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

  const persistDemoIfNeeded = useCallback((next: HomeDataset, isDemo: boolean) => {
    if (isDemo) {
      try {
        localStorage.setItem(DEMO_DATA_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora errori di quota localStorage
      }
    }
  }, []);

  const updateConnectionSettings = useCallback((next: ConnectionSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignora
    }
  }, []);

  const syncFromSheets = useCallback(async () => {
    if (!user) return;
    if (user.isDemo) {
      setSyncStatus({
        state: 'syncing',
        lastSyncedAt: syncStatus.lastSyncedAt,
        errorMessage: null,
        pendingAction: 'Aggiornamento area demo...',
      });
      await new Promise((r) => setTimeout(r, 260));
      const refreshed = loadDemoDataset();
      setDataset(refreshed);
      setSyncStatus({
        state: 'demo',
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
        pendingAction: null,
      });
      pushToast('info', 'Area demo aggiornata.');
      return;
    }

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
      const fresh = await fetchAllDataFromSheets(user.accessToken, settings.spreadsheetId.trim());
      setDataset(fresh);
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
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        errorMessage: msg,
        pendingAction: null,
      }));
      pushToast('error', msg);
    }
  }, [user, settings.spreadsheetId, syncStatus.lastSyncedAt, pushToast]);

  // Al caricamento: fetch iniziale automatico una volta autenticato
  useEffect(() => {
    if (!user) return;
    if (user.isDemo) {
      setDataset(loadDemoDataset());
      setSyncStatus({
        state: 'demo',
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
        pendingAction: null,
      });
      return;
    }

    if (settings.spreadsheetId.trim()) {
      void syncFromSheets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loginWithGoogle = useCallback(async () => {
    const authUser = await signInWithGoogle(settings.clientId, settings.allowedEmails);
    setUser(authUser);
    pushToast('success', `Accesso effettuato come ${authUser.name} (${authUser.email})`);
  }, [settings.clientId, settings.allowedEmails, pushToast]);

  const enterDemoMode = useCallback(() => {
    setUser({
      email: 'stefanostelluti1@gmail.com',
      name: 'Stefano (Modalità Locale)',
      accessToken: 'demo-token',
      expiresAt: Date.now() + 86400 * 1000,
      isDemo: true,
    });
    pushToast(
      'info',
      'Modalità Locale attiva con i dati iniziali di Casa Solaro: le modifiche restano salvate sul browser finché non colleghi Google Sheets.'
    );
  }, [pushToast]);

  const logout = useCallback(() => {
    signOutGoogle(user);
    setUser(null);
    setDataset(EMPTY_DATASET);
    setSyncStatus({
      state: 'idle',
      lastSyncedAt: null,
      errorMessage: null,
      pendingAction: null,
    });
  }, [user]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(DEMO_DATA_STORAGE_KEY);
    setDataset(DEMO_DATASET);
    pushToast('info', 'Dati demo ripristinati alla planimetria predefinita.');
  }, [pushToast]);

  const initializeSheets = useCallback(async () => {
    if (!user || user.isDemo) {
      throw new Error(
        'Accedi prima con Google OAuth per inizializzare il tuo Foglio Google reale.'
      );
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
      const result = await initializeSpreadsheetSchema(
        user.accessToken,
        settings.spreadsheetId.trim()
      );
      await saveConfigToSheet(
        user.accessToken,
        settings.spreadsheetId.trim(),
        dataset.config,
        user.email
      );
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
  }, [user, settings.spreadsheetId, dataset.config, pushToast]);

  const seedInitialData = useCallback(async () => {
    if (!user || user.isDemo) {
      throw new Error(
        'Accedi prima con Google OAuth per popolare il tuo Foglio Google reale.'
      );
    }
    if (!settings.spreadsheetId.trim()) {
      throw new Error('Inserisci prima un ID Foglio Google valido.');
    }

    setSyncStatus((prev) => ({
      ...prev,
      state: 'saving',
      pendingAction: 'Caricamento dati iniziali Casa Solaro su Google Sheets...',
      errorMessage: null,
    }));

    try {
      const result = await seedInitialDatasetToSheets(
        user.accessToken,
        settings.spreadsheetId.trim(),
        DEMO_DATASET,
        user.email
      );
      const fresh = await fetchAllDataFromSheets(user.accessToken, settings.spreadsheetId.trim());
      setDataset(fresh);
      setSyncStatus({
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
        pendingAction: null,
      });
      pushToast(
        'success',
        `Dati iniziali Casa Solaro caricati su Google Sheets (${result.populatedTabs.length} schede popolate).`
      );
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Caricamento dati iniziali non riuscito.';
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        errorMessage: msg,
        pendingAction: null,
      }));
      pushToast('error', msg);
      throw err;
    }
  }, [user, settings.spreadsheetId, pushToast]);

  const executeWrite = useCallback(
    async (
      label: string,
      remoteFn: (token: string, sheetId: string) => Promise<unknown>,
      localUpdater: (prev: HomeDataset) => HomeDataset
    ) => {
      if (!user) throw new Error('Utente non autenticato.');

      if (user.isDemo) {
        setSyncStatus((prev) => ({ ...prev, state: 'saving', pendingAction: label }));
        await new Promise((r) => setTimeout(r, 140));
        setDataset((prev) => {
          const next = localUpdater(prev);
          persistDemoIfNeeded(next, true);
          return next;
        });
        setSyncStatus({
          state: 'demo',
          lastSyncedAt: new Date().toISOString(),
          errorMessage: null,
          pendingAction: null,
        });
        pushToast('success', `${label} (salvato in locale in Modalità Demo).`);
        return;
      }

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
        await remoteFn(user.accessToken, settings.spreadsheetId.trim());
        setDataset((prev) => localUpdater(prev));
        setSyncStatus({
          state: 'synced',
          lastSyncedAt: new Date().toISOString(),
          errorMessage: null,
          pendingAction: null,
        });
        pushToast('success', `${label} — inviato a Google Sheets.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Errore: ${label}`;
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
    [user, settings.spreadsheetId, persistDemoIfNeeded, pushToast]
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
        settings,
        dataset,
        syncStatus,
        toasts,
        dismissToast,
        pushToast,
        updateConnectionSettings,
        loginWithGoogle,
        enterDemoMode,
        logout,
        syncFromSheets,
        initializeSheets,
        seedInitialData,
        resetDemoData,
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
