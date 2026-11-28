import type { HomeDataset } from '../types/models';
import { buildUnifiedLedger, computeZoneEnergy } from './calculations';

export interface AiExportPayload {
  scopeTitle: string;
  filenameSlug: string;
  jsonString: string;
  csvString: string;
  aiPromptMarkdown: string;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\n');
}

export function buildGlobalExport(dataset: HomeDataset): AiExportPayload {
  const ledger = buildUnifiedLedger(dataset);
  const zoneSummaries = dataset.zones.map((z) => {
    const energy = computeZoneEnergy(z, dataset.config);
    return {
      ...z,
      consumoAnnuoStimatoKwh: Math.round(energy.annualKwh),
      costoEnergiaAnnuoStimato: Math.round(energy.annualCost),
    };
  });

  const payload = {
    esportatoIl: new Date().toISOString(),
    proprieta: dataset.config.propertyName,
    valuta: dataset.config.currency,
    comproprietari: [dataset.config.coOwnerAName, dataset.config.coOwnerBName],
    riepilogo: {
      totaleZone: dataset.zones.length,
      superficieTotaleM2: dataset.zones
        .filter((z) => z.category === 'Stanza')
        .reduce((s, z) => s + z.areaM2, 0),
      totaleCostiAcquisto: dataset.financials
        .filter((f) => f.type === 'Acquisto')
        .reduce((s, f) => s + f.amount, 0),
      totaleArredoStimato: dataset.furniture.reduce((s, f) => s + f.estimatedCost, 0),
      totaleArredoEffettivo: dataset.furniture.reduce((s, f) => s + f.actualCost, 0),
      totaleRistrutturazioniStimate: dataset.renovations.reduce((s, r) => s + r.estimatedCost, 0),
      totaleRistrutturazioniEffettive: dataset.renovations.reduce((s, r) => s + r.actualCost, 0),
      rateMensiliAttive: ledger
        .filter((r) => r.isInstallment && r.installmentRemainingCount > 0)
        .reduce((s, r) => s + r.installmentMonthly, 0),
    },
    zone: zoneSummaries,
    arredo: dataset.furniture,
    ristrutturazioni: dataset.renovations,
    note: dataset.comments,
    finanze: dataset.financials,
    mutui: dataset.mortgages,
    documenti: dataset.documents,
  };

  const jsonString = JSON.stringify(payload, null, 2);

  const csvString = toCsv(
    [
      'ID',
      'Modulo',
      'Stanza/Zona',
      'Voce',
      'Categoria',
      'Stato',
      'Stimato',
      'Effettivo',
      'Fonte Finanziamento',
      'Data',
      'Rateizzato',
      'Rata Mensile',
      'Residuo Rate',
    ],
    ledger.map((r) => [
      r.id,
      r.sourceModule,
      r.zoneName,
      r.title,
      r.category,
      r.status,
      r.estimatedAmount,
      r.actualAmount,
      r.fundingSource,
      r.date,
      r.isInstallment ? 'Sì' : 'No',
      r.installmentMonthly,
      r.installmentRemainingAmount,
    ])
  );

  const aiPromptMarkdown = [
    `# Dataset Gestione Casa — ${dataset.config.propertyName}`,
    `Esportato il: ${new Date().toLocaleString('it-IT')} | Valuta: ${dataset.config.currency}`,
    `Comproprietari: ${dataset.config.coOwnerAName}, ${dataset.config.coOwnerBName}`,
    '',
    '## Prompt di Analisi Suggerito',
    'Analizza i nostri costi di acquisto, arredamento, ristrutturazioni, flussi di cassa delle rate mensili e priorità stanza per stanza qui sotto. Evidenzia scostamenti di budget, eventuali squilibri nella ripartizione delle spese tra i comproprietari, sovrapposizioni di rate mensili e possibili ottimizzazioni.',
    '',
    '## Dati Strutturati (JSON)',
    '```json',
    jsonString,
    '```',
  ].join('\n');

  return {
    scopeTitle: `Esportazione Completa — ${dataset.config.propertyName}`,
    filenameSlug: 'domus-esportazione-completa',
    jsonString,
    csvString,
    aiPromptMarkdown,
  };
}

export function buildZoneExport(dataset: HomeDataset, zoneId: string): AiExportPayload {
  const zone = dataset.zones.find((z) => z.id === zoneId);
  const furniture = dataset.furniture.filter((f) => f.zoneId === zoneId);
  const renovations = dataset.renovations.filter((r) => r.zoneId === zoneId);
  const comments = dataset.comments.filter((c) => c.zoneId === zoneId);
  const docs = dataset.documents.filter((d) => d.zoneId === zoneId);
  const energy = zone ? computeZoneEnergy(zone, dataset.config) : null;

  const payload = {
    esportatoIl: new Date().toISOString(),
    proprieta: dataset.config.propertyName,
    valuta: dataset.config.currency,
    zona: zone,
    stimaEnergetica: energy,
    arredo: furniture,
    ristrutturazioni: renovations,
    noteNarrative: comments,
    documentiCollegati: docs,
  };

  const jsonString = JSON.stringify(payload, null, 2);

  const csvString = toCsv(
    [
      'Tipo',
      'Nome',
      'Categoria',
      'Stato',
      'Costo Stimato',
      'Costo Effettivo',
      'Fonte Finanziamento',
      'Rata Mensile',
      'Fornitore/Impresa',
      'Note',
    ],
    [
      ...furniture.map((f) => [
        'Arredo',
        f.name,
        f.category,
        f.status,
        f.estimatedCost,
        f.actualCost,
        f.fundingSource,
        f.isInstallment ? f.installmentMonthly : 0,
        f.vendor,
        f.notes,
      ]),
      ...renovations.map((r) => [
        'Ristrutturazione',
        r.title,
        'Ristrutturazione',
        r.status,
        r.estimatedCost,
        r.actualCost,
        r.fundingSource,
        0,
        r.contractor,
        r.notes,
      ]),
    ]
  );

  const zoneName = zone?.name || 'Stanza';
  const aiPromptMarkdown = [
    `# Dettaglio Stanza / Componente: ${zoneName} (${zone?.areaM2 ?? 0} m²)`,
    `Proprietà: ${dataset.config.propertyName} | Valuta: ${dataset.config.currency}`,
    '',
    '## Prompt di Analisi Suggerito',
    `Esamina i costi di arredo pianificati ed effettivi, il registro ristrutturazioni, la stima energetica su base m² e le note narrative per "${zoneName}". Suggerisci priorità di budget, eventuali elementi mancanti e riassumi le decisioni ancora aperte.`,
    '',
    '```json',
    jsonString,
    '```',
  ].join('\n');

  return {
    scopeTitle: `Esportazione Stanza — ${zoneName}`,
    filenameSlug: `stanza-${zoneName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    jsonString,
    csvString,
    aiPromptMarkdown,
  };
}

export function buildModuleExport(
  scopeTitle: string,
  filenameSlug: string,
  data: unknown,
  csvHeaders: string[],
  csvRows: Array<Array<unknown>>,
  promptHint: string
): AiExportPayload {
  const jsonString = JSON.stringify(
    { esportatoIl: new Date().toISOString(), modulo: scopeTitle, dati: data },
    null,
    2
  );
  const csvString = toCsv(csvHeaders, csvRows);
  const aiPromptMarkdown = [
    `# ${scopeTitle}`,
    `Esportato il: ${new Date().toLocaleString('it-IT')}`,
    '',
    `## Prompt di Analisi Suggerito`,
    promptHint,
    '',
    '```json',
    jsonString,
    '```',
  ].join('\n');

  return {
    scopeTitle,
    filenameSlug,
    jsonString,
    csvString,
    aiPromptMarkdown,
  };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
