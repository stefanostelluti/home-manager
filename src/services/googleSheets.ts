import type { AppConfig, HomeDataset } from '../types/models';
import {
  SHEET_HEADERS,
  SHEET_TABS,
  type SheetTabName,
  commentToRow,
  configToRows,
  documentToRow,
  financialToRow,
  furnitureToRow,
  mortgageToRow,
  parseCommentRow,
  parseConfigRows,
  parseDocumentRow,
  parseFinancialRow,
  parseFurnitureRow,
  parseMortgageRow,
  parseRenovationRow,
  parseZoneRow,
  renovationToRow,
  zoneToRow,
} from './sheetSchema';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

interface SheetsErrorResponse {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Errore Google Sheets API (${res.status})`;
    try {
      const errJson = (await res.json()) as SheetsErrorResponse;
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignora corpo non JSON
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

interface SpreadsheetMeta {
  properties?: { title?: string };
  sheets?: Array<{
    properties: {
      sheetId: number;
      title: string;
    };
  }>;
}

export async function initializeSpreadsheetSchema(
  accessToken: string,
  spreadsheetId: string
): Promise<{ createdTabs: string[]; initializedHeaders: string[]; spreadsheetTitle: string }> {
  const meta = await sheetsFetch<SpreadsheetMeta>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );

  const existingTitles = new Set((meta.sheets || []).map((s) => s.properties.title));
  const requiredTabs = Object.values(SHEET_TABS);
  const missingTabs = requiredTabs.filter((tab) => !existingTitles.has(tab));

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: {
                title,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          })),
        }),
      }
    );
  }

  const rangesParam = requiredTabs
    .map((tab) => `ranges=${encodeURIComponent(`'${tab}'!A1:Z1`)}`)
    .join('&');

  const headerCheck = await sheetsFetch<{
    valueRanges?: Array<{ range: string; values?: string[][] }>;
  }>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${rangesParam}`,
    accessToken
  );

  const headerUpdates: Array<{ range: string; values: string[][] }> = [];
  const initializedHeaders: string[] = [];

  requiredTabs.forEach((tab, idx) => {
    const vr = headerCheck.valueRanges?.[idx];
    const hasHeader = vr?.values && vr.values[0] && vr.values[0].length > 0;
    if (!hasHeader) {
      headerUpdates.push({
        range: `'${tab}'!A1`,
        values: [SHEET_HEADERS[tab]],
      });
      initializedHeaders.push(tab);
    }
  });

  if (headerUpdates.length > 0) {
    await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: headerUpdates,
        }),
      }
    );
  }

  return {
    createdTabs: missingTabs,
    initializedHeaders,
    spreadsheetTitle: meta.properties?.title || 'Foglio Google',
  };
}

export async function fetchAllDataFromSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<HomeDataset> {
  const tabs = Object.values(SHEET_TABS);
  const rangesParam = tabs
    .map((tab) => `ranges=${encodeURIComponent(`'${tab}'!A2:Z2000`)}`)
    .join('&');

  const res = await sheetsFetch<{
    valueRanges?: Array<{ range: string; values?: string[][] }>;
  }>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${rangesParam}`,
    accessToken
  );

  const getRows = (tab: SheetTabName): string[][] => {
    const idx = tabs.indexOf(tab);
    return res.valueRanges?.[idx]?.values || [];
  };

  return {
    config: parseConfigRows(getRows(SHEET_TABS.CONFIG)),
    zones: getRows(SHEET_TABS.ZONES)
      .map(parseZoneRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    furniture: getRows(SHEET_TABS.FURNITURE)
      .map(parseFurnitureRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    renovations: getRows(SHEET_TABS.RENOVATIONS)
      .map(parseRenovationRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    comments: getRows(SHEET_TABS.COMMENTS)
      .map(parseCommentRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    financials: getRows(SHEET_TABS.FINANCIALS)
      .map(parseFinancialRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    mortgages: getRows(SHEET_TABS.MORTGAGE)
      .map(parseMortgageRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
    documents: getRows(SHEET_TABS.DOCUMENTS)
      .map(parseDocumentRow)
      .filter((x): x is NonNullable<typeof x> => x !== null),
  };
}

export async function upsertSheetRow(
  accessToken: string,
  spreadsheetId: string,
  tabName: SheetTabName,
  id: string,
  rowValues: string[]
): Promise<'updated' | 'appended'> {
  const colRes = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `'${tabName}'!A2:A2000`
    )}`,
    accessToken
  );

  const existingIds = (colRes.values || []).map((r) => (r[0] ?? '').trim());
  const matchIdx = existingIds.findIndex((existingId) => existingId === id);

  if (matchIdx >= 0) {
    const rowNumber = matchIdx + 2;
    await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `'${tabName}'!A${rowNumber}`
      )}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          values: [rowValues],
        }),
      }
    );
    return 'updated';
  }

  await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `'${tabName}'!A:Z`
    )}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [rowValues],
      }),
    }
  );
  return 'appended';
}

export async function deleteSheetRow(
  accessToken: string,
  spreadsheetId: string,
  tabName: SheetTabName,
  id: string
): Promise<boolean> {
  const [meta, colRes] = await Promise.all([
    sheetsFetch<SpreadsheetMeta>(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties(sheetId,title)`,
      accessToken
    ),
    sheetsFetch<{ values?: string[][] }>(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `'${tabName}'!A2:A2000`
      )}`,
      accessToken
    ),
  ]);

  const sheet = meta.sheets?.find((s) => s.properties.title === tabName);
  if (!sheet) return false;

  const existingIds = (colRes.values || []).map((r) => (r[0] ?? '').trim());
  const matchIdx = existingIds.findIndex((existingId) => existingId === id);
  if (matchIdx < 0) return false;

  const zeroBasedRowIndex = matchIdx + 1;
  await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheet.properties.sheetId,
                dimension: 'ROWS',
                startIndex: zeroBasedRowIndex,
                endIndex: zeroBasedRowIndex + 1,
              },
            },
          },
        ],
      }),
    }
  );
  return true;
}

export async function saveConfigToSheet(
  accessToken: string,
  spreadsheetId: string,
  config: AppConfig,
  updatedBy: string
): Promise<void> {
  const rows = configToRows(config, updatedBy);
  await sheetsFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `'${SHEET_TABS.CONFIG}'!A2:D${rows.length + 1}`
    )}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: rows,
      }),
    }
  );
}

/**
 * Popola un Foglio Google appena inizializzato con i dati di partenza (Config, Zone, Finanze, Mutuo, Note)
 * scrivendo solo nelle schede attualmente vuote (dalla riga 2 in poi) per evitare sovrascritture accidentali.
 */
export async function seedInitialDatasetToSheets(
  accessToken: string,
  spreadsheetId: string,
  seed: HomeDataset,
  updatedBy: string
): Promise<{ populatedTabs: string[]; skippedTabs: string[] }> {
  await initializeSpreadsheetSchema(accessToken, spreadsheetId);

  const existing = await fetchAllDataFromSheets(accessToken, spreadsheetId);
  const updates: Array<{ range: string; values: string[][] }> = [];
  const populatedTabs: string[] = [];
  const skippedTabs: string[] = [];

  // Config sempre aggiornata con i valori base
  updates.push({
    range: `'${SHEET_TABS.CONFIG}'!A2`,
    values: configToRows(seed.config, updatedBy),
  });
  populatedTabs.push(SHEET_TABS.CONFIG);

  const pushIfEmpty = (tab: SheetTabName, existingCount: number, rows: string[][]) => {
    if (rows.length === 0) return;
    if (existingCount > 0) {
      skippedTabs.push(tab);
      return;
    }
    updates.push({
      range: `'${tab}'!A2`,
      values: rows,
    });
    populatedTabs.push(tab);
  };

  pushIfEmpty(SHEET_TABS.ZONES, existing.zones.length, seed.zones.map(zoneToRow));
  pushIfEmpty(SHEET_TABS.FURNITURE, existing.furniture.length, seed.furniture.map(furnitureToRow));
  pushIfEmpty(
    SHEET_TABS.RENOVATIONS,
    existing.renovations.length,
    seed.renovations.map(renovationToRow)
  );
  pushIfEmpty(SHEET_TABS.COMMENTS, existing.comments.length, seed.comments.map(commentToRow));
  pushIfEmpty(
    SHEET_TABS.FINANCIALS,
    existing.financials.length,
    seed.financials.map(financialToRow)
  );
  pushIfEmpty(SHEET_TABS.MORTGAGE, existing.mortgages.length, seed.mortgages.map(mortgageToRow));
  pushIfEmpty(SHEET_TABS.DOCUMENTS, existing.documents.length, seed.documents.map(documentToRow));

  if (updates.length > 0) {
    await sheetsFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updates,
        }),
      }
    );
  }

  return { populatedTabs, skippedTabs };
}
