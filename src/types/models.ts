export type ZoneCategory = 'Stanza' | 'Strutturale' | 'Impianti' | 'Esterno';
export type ZoneShapeType = 'pin' | 'polygon';

export interface PointCoord {
  /** Percentuale della larghezza della planimetria (0..100) */
  x: number;
  /** Percentuale dell'altezza della planimetria (0..100) */
  y: number;
}

export interface Zone {
  id: string;
  name: string;
  category: ZoneCategory;
  areaM2: number;
  shapeType: ZoneShapeType;
  /** Punto singolo per 'pin', array di >=3 punti per 'polygon' */
  coordinates: PointCoord[];
  color: string;
  /** Moltiplicatore applicato al consumo base kWh/m²/anno */
  energyFactor: number;
  description: string;
  updatedAt: string;
}

export type PurchaseStatus = 'Pianificato' | 'Ordinato' | 'Consegnato/Installato';

export interface FurnitureItem {
  id: string;
  zoneId: string;
  name: string;
  category: string;
  status: PurchaseStatus;
  estimatedCost: number;
  actualCost: number;
  fundingSource: string;
  isInstallment: boolean;
  installmentTotal: number;
  installmentCount: number;
  installmentMonthly: number;
  installmentPaidCount: number;
  installmentStartDate: string;
  installmentEndDate: string;
  vendor: string;
  productUrl: string;
  notes: string;
  updatedAt: string;
}

export type RenovationStatus = 'Pianificato' | 'In Corso' | 'Completato';

export interface RenovationLog {
  id: string;
  zoneId: string;
  title: string;
  status: RenovationStatus;
  targetDate: string;
  completedDate: string;
  estimatedCost: number;
  actualCost: number;
  contractor: string;
  contractorContact: string;
  fundingSource: string;
  notes: string;
  updatedAt: string;
}

export interface ZoneComment {
  id: string;
  zoneId: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  contentMarkdown: string;
  tags: string[];
}

export type FinancialEntryType = 'Acquisto' | 'Spesa Generale';
export type PaymentStatus = 'Pagato' | 'In Sospeso' | 'Programmato';

export interface FinancialEntry {
  id: string;
  type: FinancialEntryType;
  category: string;
  title: string;
  amount: number;
  date: string;
  fundingSource: string;
  isInstallment: boolean;
  installmentCount: number;
  installmentMonthly: number;
  installmentPaidCount: number;
  installmentStartDate: string;
  installmentEndDate: string;
  status: PaymentStatus;
  notes: string;
  updatedAt: string;
}

export type MortgageRateType = 'Fisso' | 'Variabile' | 'Misto';

export interface MortgageProfile {
  id: string;
  lender: string;
  principal: number;
  annualInterestRate: number;
  durationYears: number;
  startDate: string;
  monthlyPayment: number;
  rateType: MortgageRateType;
  notes: string;
  updatedAt: string;
}

export type DocumentCategory =
  | 'Atti Notarili (Rogito)'
  | 'Mutuo e Ammortamento'
  | 'Visure Catastali e Planimetrie'
  | 'Fatture, Ricevute e Garanzie'
  | 'Altro';

export interface DocumentItem {
  id: string;
  category: DocumentCategory;
  title: string;
  driveUrl: string;
  zoneId: string;
  documentDate: string;
  notes: string;
  uploadedBy: string;
  updatedAt: string;
}

export interface AppConfig {
  propertyName: string;
  floorplanImageUrl: string;
  currency: string;
  energyRateKwhEur: number;
  baselineKwhPerM2Year: number;
  coOwnerAName: string;
  coOwnerBName: string;
}

export interface HomeDataset {
  config: AppConfig;
  zones: Zone[];
  furniture: FurnitureItem[];
  renovations: RenovationLog[];
  comments: ZoneComment[];
  financials: FinancialEntry[];
  mortgages: MortgageProfile[];
  documents: DocumentItem[];
}

export interface AuthUser {
  email: string;
  name: string;
  picture?: string;
  accessToken: string;
  expiresAt: number;
  isDemo: boolean;
}

export interface ConnectionSettings {
  clientId: string;
  spreadsheetId: string;
  allowedEmails: string[];
}

export type SyncState = 'idle' | 'syncing' | 'saving' | 'synced' | 'error' | 'demo';

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  pendingAction: string | null;
}

export type ActiveTab = 'floorplan' | 'financials' | 'mortgage' | 'documents' | 'settings';
