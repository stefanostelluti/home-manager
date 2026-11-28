import type {
  AppConfig,
  DocumentCategory,
  DocumentItem,
  FinancialEntry,
  FinancialEntryType,
  FurnitureItem,
  MortgageProfile,
  MortgageRateType,
  PaymentStatus,
  PointCoord,
  PurchaseStatus,
  RenovationLog,
  RenovationStatus,
  Zone,
  ZoneCategory,
  ZoneComment,
  ZoneShapeType,
} from '../types/models';

export const SHEET_TABS = {
  CONFIG: 'Config',
  ZONES: 'Zones',
  FURNITURE: 'Furniture',
  RENOVATIONS: 'Renovations',
  COMMENTS: 'Comments',
  FINANCIALS: 'Financials',
  MORTGAGE: 'Mortgage',
  DOCUMENTS: 'Documents',
} as const;

export type SheetTabName = (typeof SHEET_TABS)[keyof typeof SHEET_TABS];

export const SHEET_HEADERS: Record<SheetTabName, string[]> = {
  [SHEET_TABS.CONFIG]: ['key', 'value', 'updated_at', 'updated_by'],
  [SHEET_TABS.ZONES]: [
    'id',
    'name',
    'category',
    'area_m2',
    'shape_type',
    'coordinates_json',
    'color',
    'energy_factor',
    'description',
    'updated_at',
  ],
  [SHEET_TABS.FURNITURE]: [
    'id',
    'zone_id',
    'name',
    'category',
    'status',
    'estimated_cost',
    'actual_cost',
    'funding_source',
    'is_installment',
    'installment_total',
    'installment_count',
    'installment_monthly',
    'installment_paid_count',
    'installment_start_date',
    'installment_end_date',
    'vendor',
    'product_url',
    'notes',
    'updated_at',
  ],
  [SHEET_TABS.RENOVATIONS]: [
    'id',
    'zone_id',
    'title',
    'status',
    'target_date',
    'completed_date',
    'estimated_cost',
    'actual_cost',
    'contractor',
    'contractor_contact',
    'funding_source',
    'notes',
    'updated_at',
  ],
  [SHEET_TABS.COMMENTS]: [
    'id',
    'zone_id',
    'author_name',
    'author_email',
    'created_at',
    'content_markdown',
    'tags',
  ],
  [SHEET_TABS.FINANCIALS]: [
    'id',
    'type',
    'category',
    'title',
    'amount',
    'date',
    'funding_source',
    'is_installment',
    'installment_count',
    'installment_monthly',
    'installment_paid_count',
    'installment_start_date',
    'installment_end_date',
    'status',
    'notes',
    'updated_at',
  ],
  [SHEET_TABS.MORTGAGE]: [
    'id',
    'lender',
    'principal',
    'annual_interest_rate',
    'duration_years',
    'start_date',
    'monthly_payment',
    'rate_type',
    'notes',
    'updated_at',
  ],
  [SHEET_TABS.DOCUMENTS]: [
    'id',
    'category',
    'title',
    'drive_url',
    'zone_id',
    'document_date',
    'notes',
    'uploaded_by',
    'updated_at',
  ],
};

export const DEFAULT_FLOORPLAN_PATH = `${import.meta.env.BASE_URL}default-floorplan.png`;

export const DEFAULT_CONFIG: AppConfig = {
  propertyName: import.meta.env.VITE_PROPERTY_NAME || 'Domus',
  floorplanImageUrl: DEFAULT_FLOORPLAN_PATH,
  currency: 'EUR',
  energyRateKwhEur: 0.28,
  baselineKwhPerM2Year: 42,
  coOwnerAName: 'Comproprietario A',
  coOwnerBName: 'Comproprietario B',
};

const toNum = (val: string | undefined, fallback = 0): number => {
  if (val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const toBool = (val: string | undefined): boolean => {
  if (!val) return false;
  return val.toLowerCase() === 'true' || val === '1' || val.toLowerCase() === 'yes' || val.toLowerCase() === 'si';
};

const str = (val: string | undefined): string => (val ?? '').trim();

const normalizeZoneCategory = (val: string): ZoneCategory => {
  switch (val) {
    case 'Room':
    case 'Stanza':
      return 'Stanza';
    case 'Structural':
    case 'Strutturale':
      return 'Strutturale';
    case 'Utility':
    case 'Impianti':
      return 'Impianti';
    case 'Outdoor':
    case 'Esterno':
      return 'Esterno';
    default:
      return 'Stanza';
  }
};

const normalizePurchaseStatus = (val: string): PurchaseStatus => {
  switch (val) {
    case 'Ordered':
    case 'Ordinato':
      return 'Ordinato';
    case 'Delivered/Installed':
    case 'Consegnato/Installato':
      return 'Consegnato/Installato';
    default:
      return 'Pianificato';
  }
};

const normalizeRenovationStatus = (val: string): RenovationStatus => {
  switch (val) {
    case 'In Progress':
    case 'In Corso':
      return 'In Corso';
    case 'Completed':
    case 'Completato':
      return 'Completato';
    default:
      return 'Pianificato';
  }
};

const normalizeFinancialType = (val: string): FinancialEntryType => {
  if (val === 'General Expense' || val === 'Spesa Generale') return 'Spesa Generale';
  return 'Acquisto';
};

const normalizePaymentStatus = (val: string): PaymentStatus => {
  switch (val) {
    case 'Pending':
    case 'In Sospeso':
      return 'In Sospeso';
    case 'Scheduled':
    case 'Programmato':
      return 'Programmato';
    default:
      return 'Pagato';
  }
};

const normalizeMortgageRate = (val: string): MortgageRateType => {
  switch (val) {
    case 'Variable':
    case 'Variabile':
      return 'Variabile';
    case 'Mixed':
    case 'Misto':
      return 'Misto';
    default:
      return 'Fisso';
  }
};

const normalizeDocCategory = (val: string): DocumentCategory => {
  switch (val) {
    case 'Notarized Deeds (Rogito)':
    case 'Atti Notarili (Rogito)':
      return 'Atti Notarili (Rogito)';
    case 'Mortgage & Amortization':
    case 'Mutuo e Ammortamento':
      return 'Mutuo e Ammortamento';
    case 'Cadastral Records (Visure & Blueprints)':
    case 'Visure Catastali e Planimetrie':
      return 'Visure Catastali e Planimetrie';
    case 'Invoices, Receipts & Warranties':
    case 'Fatture, Ricevute e Garanzie':
      return 'Fatture, Ricevute e Garanzie';
    default:
      return 'Altro';
  }
};

export function parseConfigRows(rows: string[][]): AppConfig {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row[0]) map.set(row[0].trim(), row[1] ?? '');
  }
  return {
    propertyName: map.get('property_name') || DEFAULT_CONFIG.propertyName,
    floorplanImageUrl: map.get('floorplan_image_url') || DEFAULT_CONFIG.floorplanImageUrl,
    currency: map.get('currency') || DEFAULT_CONFIG.currency,
    energyRateKwhEur: toNum(map.get('energy_rate_kwh_eur'), DEFAULT_CONFIG.energyRateKwhEur),
    baselineKwhPerM2Year: toNum(
      map.get('baseline_kwh_per_m2_year'),
      DEFAULT_CONFIG.baselineKwhPerM2Year
    ),
    coOwnerAName: map.get('co_owner_a_name') || DEFAULT_CONFIG.coOwnerAName,
    coOwnerBName: map.get('co_owner_b_name') || DEFAULT_CONFIG.coOwnerBName,
  };
}

export function configToRows(config: AppConfig, updatedBy: string): string[][] {
  const now = new Date().toISOString();
  return [
    ['property_name', config.propertyName, now, updatedBy],
    ['floorplan_image_url', config.floorplanImageUrl, now, updatedBy],
    ['currency', config.currency, now, updatedBy],
    ['energy_rate_kwh_eur', String(config.energyRateKwhEur), now, updatedBy],
    ['baseline_kwh_per_m2_year', String(config.baselineKwhPerM2Year), now, updatedBy],
    ['co_owner_a_name', config.coOwnerAName, now, updatedBy],
    ['co_owner_b_name', config.coOwnerBName, now, updatedBy],
  ];
}

export function parseZoneRow(r: string[]): Zone | null {
  if (!r[0]) return null;
  let coords: PointCoord[] = [{ x: 50, y: 50 }];
  try {
    const parsed = JSON.parse(r[5] || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) {
      coords = parsed;
    } else if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      coords = [parsed];
    }
  } catch {
    coords = [{ x: 50, y: 50 }];
  }
  return {
    id: str(r[0]),
    name: str(r[1]) || 'Zona senza nome',
    category: normalizeZoneCategory(str(r[2])),
    areaM2: toNum(r[3], 12),
    shapeType: (str(r[4]) as ZoneShapeType) || (coords.length >= 3 ? 'polygon' : 'pin'),
    coordinates: coords,
    color: str(r[6]) || '#C2410C',
    energyFactor: toNum(r[7], 1),
    description: str(r[8]),
    updatedAt: str(r[9]) || new Date().toISOString(),
  };
}

export function zoneToRow(z: Zone): string[] {
  return [
    z.id,
    z.name,
    z.category,
    String(z.areaM2),
    z.shapeType,
    JSON.stringify(z.coordinates),
    z.color,
    String(z.energyFactor),
    z.description,
    z.updatedAt,
  ];
}

export function parseFurnitureRow(r: string[]): FurnitureItem | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    zoneId: str(r[1]),
    name: str(r[2]),
    category: str(r[3]) || 'Arredo',
    status: normalizePurchaseStatus(str(r[4])),
    estimatedCost: toNum(r[5]),
    actualCost: toNum(r[6]),
    fundingSource: str(r[7]) || 'Risparmi Comuni',
    isInstallment: toBool(r[8]),
    installmentTotal: toNum(r[9]),
    installmentCount: toNum(r[10]),
    installmentMonthly: toNum(r[11]),
    installmentPaidCount: toNum(r[12]),
    installmentStartDate: str(r[13]),
    installmentEndDate: str(r[14]),
    vendor: str(r[15]),
    productUrl: str(r[16]),
    notes: str(r[17]),
    updatedAt: str(r[18]) || new Date().toISOString(),
  };
}

export function furnitureToRow(f: FurnitureItem): string[] {
  return [
    f.id,
    f.zoneId,
    f.name,
    f.category,
    f.status,
    String(f.estimatedCost),
    String(f.actualCost),
    f.fundingSource,
    String(f.isInstallment),
    String(f.installmentTotal),
    String(f.installmentCount),
    String(f.installmentMonthly),
    String(f.installmentPaidCount),
    f.installmentStartDate,
    f.installmentEndDate,
    f.vendor,
    f.productUrl,
    f.notes,
    f.updatedAt,
  ];
}

export function parseRenovationRow(r: string[]): RenovationLog | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    zoneId: str(r[1]),
    title: str(r[2]),
    status: normalizeRenovationStatus(str(r[3])),
    targetDate: str(r[4]),
    completedDate: str(r[5]),
    estimatedCost: toNum(r[6]),
    actualCost: toNum(r[7]),
    contractor: str(r[8]),
    contractorContact: str(r[9]),
    fundingSource: str(r[10]) || 'Risparmi Comuni',
    notes: str(r[11]),
    updatedAt: str(r[12]) || new Date().toISOString(),
  };
}

export function renovationToRow(item: RenovationLog): string[] {
  return [
    item.id,
    item.zoneId,
    item.title,
    item.status,
    item.targetDate,
    item.completedDate,
    String(item.estimatedCost),
    String(item.actualCost),
    item.contractor,
    item.contractorContact,
    item.fundingSource,
    item.notes,
    item.updatedAt,
  ];
}

export function parseCommentRow(r: string[]): ZoneComment | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    zoneId: str(r[1]),
    authorName: str(r[2]) || 'Comproprietario',
    authorEmail: str(r[3]),
    createdAt: str(r[4]) || new Date().toISOString(),
    contentMarkdown: r[5] ?? '',
    tags: str(r[6])
      ? str(r[6])
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
  };
}

export function commentToRow(c: ZoneComment): string[] {
  return [
    c.id,
    c.zoneId,
    c.authorName,
    c.authorEmail,
    c.createdAt,
    c.contentMarkdown,
    c.tags.join(', '),
  ];
}

export function parseFinancialRow(r: string[]): FinancialEntry | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    type: normalizeFinancialType(str(r[1])),
    category: str(r[2]) || 'Altro',
    title: str(r[3]),
    amount: toNum(r[4]),
    date: str(r[5]),
    fundingSource: str(r[6]) || 'Risparmi Comuni',
    isInstallment: toBool(r[7]),
    installmentCount: toNum(r[8]),
    installmentMonthly: toNum(r[9]),
    installmentPaidCount: toNum(r[10]),
    installmentStartDate: str(r[11]),
    installmentEndDate: str(r[12]),
    status: normalizePaymentStatus(str(r[13])),
    notes: str(r[14]),
    updatedAt: str(r[15]) || new Date().toISOString(),
  };
}

export function financialToRow(f: FinancialEntry): string[] {
  return [
    f.id,
    f.type,
    f.category,
    f.title,
    String(f.amount),
    f.date,
    f.fundingSource,
    String(f.isInstallment),
    String(f.installmentCount),
    String(f.installmentMonthly),
    String(f.installmentPaidCount),
    f.installmentStartDate,
    f.installmentEndDate,
    f.status,
    f.notes,
    f.updatedAt,
  ];
}

export function parseMortgageRow(r: string[]): MortgageProfile | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    lender: str(r[1]),
    principal: toNum(r[2]),
    annualInterestRate: toNum(r[3]),
    durationYears: toNum(r[4], 25),
    startDate: str(r[5]),
    monthlyPayment: toNum(r[6]),
    rateType: normalizeMortgageRate(str(r[7])),
    notes: str(r[8]),
    updatedAt: str(r[9]) || new Date().toISOString(),
  };
}

export function mortgageToRow(m: MortgageProfile): string[] {
  return [
    m.id,
    m.lender,
    String(m.principal),
    String(m.annualInterestRate),
    String(m.durationYears),
    m.startDate,
    String(m.monthlyPayment),
    m.rateType,
    m.notes,
    m.updatedAt,
  ];
}

export function parseDocumentRow(r: string[]): DocumentItem | null {
  if (!r[0]) return null;
  return {
    id: str(r[0]),
    category: normalizeDocCategory(str(r[1])),
    title: str(r[2]),
    driveUrl: str(r[3]),
    zoneId: str(r[4]),
    documentDate: str(r[5]),
    notes: str(r[6]),
    uploadedBy: str(r[7]),
    updatedAt: str(r[8]) || new Date().toISOString(),
  };
}

export function documentToRow(d: DocumentItem): string[] {
  return [
    d.id,
    d.category,
    d.title,
    d.driveUrl,
    d.zoneId,
    d.documentDate,
    d.notes,
    d.uploadedBy,
    d.updatedAt,
  ];
}
