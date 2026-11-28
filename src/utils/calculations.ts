import type {
  AppConfig,
  FinancialEntry,
  FurnitureItem,
  HomeDataset,
  MortgageProfile,
  PointCoord,
  RenovationLog,
  Zone,
} from '../types/models';

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  const ts = Date.now().toString(36).slice(-5);
  return `${prefix}_${ts}_${rand}`;
}

export function formatCurrency(amount: number, currency = 'EUR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    return `${currency} ${Math.round(safe).toLocaleString('it-IT')}`;
  }
}

export function formatCurrencyExact(amount: number, currency = 'EUR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toFixed(2)}`;
  }
}

export function getPolygonCentroid(coords: PointCoord[]): PointCoord {
  if (!coords || coords.length === 0) return { x: 50, y: 50 };
  if (coords.length === 1) return coords[0];
  let sumX = 0;
  let sumY = 0;
  for (const pt of coords) {
    sumX += pt.x;
    sumY += pt.y;
  }
  return {
    x: sumX / coords.length,
    y: sumY / coords.length,
  };
}

export interface ZoneEnergyEstimate {
  annualKwh: number;
  monthlyKwh: number;
  annualCost: number;
  monthlyCost: number;
  breakdown: {
    hvacKwh: number;
    lightingKwh: number;
    appliancesKwh: number;
  };
}

export function computeZoneEnergy(zone: Zone, config: AppConfig): ZoneEnergyEstimate {
  const area = Math.max(0, zone.areaM2);
  const factor = Math.max(0, zone.energyFactor);
  const annualKwh = area * config.baselineKwhPerM2Year * factor;
  const monthlyKwh = annualKwh / 12;
  const annualCost = annualKwh * config.energyRateKwhEur;
  const monthlyCost = annualCost / 12;

  const applianceRatio = factor >= 1.2 ? 0.42 : factor >= 0.9 ? 0.28 : 0.15;
  const lightingRatio = 0.18;
  const hvacRatio = Math.max(0, 1 - applianceRatio - lightingRatio);

  return {
    annualKwh,
    monthlyKwh,
    annualCost,
    monthlyCost,
    breakdown: {
      hvacKwh: annualKwh * hvacRatio,
      lightingKwh: annualKwh * lightingRatio,
      appliancesKwh: annualKwh * applianceRatio,
    },
  };
}

export interface UnifiedExpenseRow {
  id: string;
  sourceModule: 'Arredo' | 'Ristrutturazione' | 'Acquisto' | 'Spesa Generale';
  zoneId: string;
  zoneName: string;
  title: string;
  category: string;
  status: string;
  estimatedAmount: number;
  actualAmount: number;
  effectiveAmount: number;
  fundingSource: string;
  date: string;
  isInstallment: boolean;
  installmentMonthly: number;
  installmentRemainingAmount: number;
  installmentRemainingCount: number;
  installmentCount: number;
  installmentPaidCount: number;
  installmentStartDate: string;
  installmentEndDate: string;
}

export function buildUnifiedLedger(dataset: HomeDataset): UnifiedExpenseRow[] {
  const zoneMap = new Map(dataset.zones.map((z) => [z.id, z.name]));
  const rows: UnifiedExpenseRow[] = [];

  for (const item of dataset.furniture) {
    const effective = item.actualCost > 0 ? item.actualCost : item.estimatedCost;
    const remCount = Math.max(0, item.installmentCount - item.installmentPaidCount);
    const remAmt = item.isInstallment ? remCount * item.installmentMonthly : 0;
    rows.push({
      id: item.id,
      sourceModule: 'Arredo',
      zoneId: item.zoneId,
      zoneName: zoneMap.get(item.zoneId) || 'Non assegnato',
      title: item.name,
      category: item.category || 'Arredo',
      status: item.status,
      estimatedAmount: item.estimatedCost,
      actualAmount: item.actualCost,
      effectiveAmount: effective,
      fundingSource: item.fundingSource || 'Risparmi Comuni',
      date: item.installmentStartDate || item.updatedAt.slice(0, 10),
      isInstallment: item.isInstallment,
      installmentMonthly: item.installmentMonthly,
      installmentRemainingAmount: remAmt,
      installmentRemainingCount: remCount,
      installmentCount: item.installmentCount,
      installmentPaidCount: item.installmentPaidCount,
      installmentStartDate: item.installmentStartDate,
      installmentEndDate: item.installmentEndDate,
    });
  }

  for (const r of dataset.renovations) {
    const effective = r.actualCost > 0 ? r.actualCost : r.estimatedCost;
    rows.push({
      id: r.id,
      sourceModule: 'Ristrutturazione',
      zoneId: r.zoneId,
      zoneName: zoneMap.get(r.zoneId) || 'Intera Casa',
      title: r.title,
      category: 'Ristrutturazione',
      status: r.status,
      estimatedAmount: r.estimatedCost,
      actualAmount: r.actualCost,
      effectiveAmount: effective,
      fundingSource: r.fundingSource || 'Risparmi Comuni',
      date: r.completedDate || r.targetDate || r.updatedAt.slice(0, 10),
      isInstallment: false,
      installmentMonthly: 0,
      installmentRemainingAmount: 0,
      installmentRemainingCount: 0,
      installmentCount: 0,
      installmentPaidCount: 0,
      installmentStartDate: '',
      installmentEndDate: '',
    });
  }

  for (const f of dataset.financials) {
    const remCount = Math.max(0, f.installmentCount - f.installmentPaidCount);
    const remAmt = f.isInstallment ? remCount * f.installmentMonthly : 0;
    rows.push({
      id: f.id,
      sourceModule: f.type,
      zoneId: '',
      zoneName: 'Intera Proprietà',
      title: f.title,
      category: f.category,
      status: f.status,
      estimatedAmount: f.amount,
      actualAmount: f.status === 'Pagato' ? f.amount : 0,
      effectiveAmount: f.amount,
      fundingSource: f.fundingSource || 'Risparmi Comuni',
      date: f.date || f.updatedAt.slice(0, 10),
      isInstallment: f.isInstallment,
      installmentMonthly: f.installmentMonthly,
      installmentRemainingAmount: remAmt,
      installmentRemainingCount: remCount,
      installmentCount: f.installmentCount,
      installmentPaidCount: f.installmentPaidCount,
      installmentStartDate: f.installmentStartDate,
      installmentEndDate: f.installmentEndDate,
    });
  }

  return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getFundingSourceOptions(config: AppConfig): string[] {
  return [
    config.coOwnerAName || 'Stefano',
    config.coOwnerBName || 'Alice',
    'Conto Condiviso',
    'Altri Risparmi',
    'Mutuo / Finanziamento',
    'Famiglia / Regalo',
  ];
}

export interface AmortizationYearRow {
  year: number;
  calendarYear: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  endingBalance: number;
}

export interface MortgageComputation {
  monthlyPayment: number;
  totalPayments: number;
  totalInterest: number;
  monthsElapsed: number;
  remainingBalance: number;
  payoffDate: string;
  yearlySchedule: AmortizationYearRow[];
}

export function computeMortgageSchedule(m: MortgageProfile): MortgageComputation {
  const principal = Math.max(0, m.principal);
  const years = Math.max(1, Math.round(m.durationYears));
  const totalMonths = years * 12;
  const monthlyRate = Math.max(0, m.annualInterestRate) / 100 / 12;

  let calculatedMonthly = 0;
  if (monthlyRate === 0) {
    calculatedMonthly = principal / totalMonths;
  } else {
    const pow = Math.pow(1 + monthlyRate, totalMonths);
    calculatedMonthly = (principal * (monthlyRate * pow)) / (pow - 1);
  }

  const monthlyPayment = m.monthlyPayment > 0 ? m.monthlyPayment : calculatedMonthly;
  const start = m.startDate ? new Date(m.startDate) : new Date();
  const startYear = Number.isNaN(start.getTime()) ? new Date().getFullYear() : start.getFullYear();

  const now = new Date();
  const monthsElapsed = Math.max(
    0,
    Math.min(
      totalMonths,
      (now.getFullYear() - startYear) * 12 + (now.getMonth() - (start.getMonth() || 0))
    )
  );

  let balance = principal;
  let totalInterest = 0;
  let remainingAtNow = principal;
  const yearlySchedule: AmortizationYearRow[] = [];

  for (let y = 1; y <= years; y++) {
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let mo = 1; mo <= 12; mo++) {
      const monthIndex = (y - 1) * 12 + mo;
      if (balance <= 0.01) break;
      const interest = balance * monthlyRate;
      let principalPart = calculatedMonthly - interest;
      if (principalPart > balance) principalPart = balance;
      balance = Math.max(0, balance - principalPart);
      yearPrincipal += principalPart;
      yearInterest += interest;
      totalInterest += interest;
      if (monthIndex === monthsElapsed) {
        remainingAtNow = balance;
      }
    }

    yearlySchedule.push({
      year: y,
      calendarYear: startYear + y - 1,
      principalPaid: yearPrincipal,
      interestPaid: yearInterest,
      totalPaid: yearPrincipal + yearInterest,
      endingBalance: balance,
    });
  }

  const payoff = new Date(start);
  if (!Number.isNaN(payoff.getTime())) {
    payoff.setFullYear(payoff.getFullYear() + years);
  }

  return {
    monthlyPayment,
    totalPayments: principal + totalInterest,
    totalInterest,
    monthsElapsed,
    remainingBalance: monthsElapsed === 0 ? principal : remainingAtNow,
    payoffDate: Number.isNaN(payoff.getTime())
      ? `${startYear + years}`
      : payoff.toISOString().slice(0, 10),
    yearlySchedule,
  };
}

export function summarizeZoneTotals(
  zoneId: string,
  furniture: FurnitureItem[],
  renovations: RenovationLog[]
) {
  const zFurn = furniture.filter((f) => f.zoneId === zoneId);
  const zRen = renovations.filter((r) => r.zoneId === zoneId);

  const furnitureEstimated = zFurn.reduce((sum, f) => sum + f.estimatedCost, 0);
  const furnitureActual = zFurn.reduce((sum, f) => sum + f.actualCost, 0);
  const renovationEstimated = zRen.reduce((sum, r) => sum + r.estimatedCost, 0);
  const renovationActual = zRen.reduce((sum, r) => sum + r.actualCost, 0);

  return {
    furnitureCount: zFurn.length,
    renovationCount: zRen.length,
    furnitureEstimated,
    furnitureActual,
    renovationEstimated,
    renovationActual,
    totalPlanned: furnitureEstimated + renovationEstimated,
    totalActual: furnitureActual + renovationActual,
  };
}

export function sumAcquisitionByType(financials: FinancialEntry[]) {
  const acquisition = financials
    .filter((f) => f.type === 'Acquisto')
    .reduce((s, f) => s + f.amount, 0);
  const general = financials
    .filter((f) => f.type === 'Spesa Generale')
    .reduce((s, f) => s + f.amount, 0);
  return { acquisition, general };
}
