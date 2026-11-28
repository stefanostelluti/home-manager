import React, { useState } from 'react';
import { AiExportModal } from './components/AiExportModal';
import { AppShell } from './components/AppShell';
import { AuthGate } from './components/AuthGate';
import { DocumentsModule } from './components/documents/DocumentsModule';
import { FinancialsModule } from './components/financials/FinancialsModule';
import { FloorPlanHub } from './components/floorplan/FloorPlanHub';
import { MortgageModule } from './components/mortgage/MortgageModule';
import { SettingsModule } from './components/settings/SettingsModule';
import { HomeDataProvider, useHomeData } from './context/HomeDataContext';
import { ThemeProvider } from './context/ThemeContext';
import type { ActiveTab } from './types/models';
import { buildUnifiedLedger, computeMortgageSchedule, computeZoneEnergy } from './utils/calculations';
import {
  type AiExportPayload,
  buildGlobalExport,
  buildModuleExport,
  buildZoneExport,
} from './utils/exportAi';

const HomeManagerApp: React.FC = () => {
  const { user, dataset } = useHomeData();
  const [activeTab, setActiveTab] = useState<ActiveTab>('floorplan');
  const [exportPayload, setExportPayload] = useState<AiExportPayload | null>(null);

  if (!user) {
    return <AuthGate />;
  }

  const handleGlobalExport = () => {
    setExportPayload(buildGlobalExport(dataset));
  };

  const handleZoneExport = (zoneId: string) => {
    setExportPayload(buildZoneExport(dataset, zoneId));
  };

  const handleFloorPlanModuleExport = () => {
    const rows = dataset.zones.map((z) => {
      const e = computeZoneEnergy(z, dataset.config);
      const furnAct = dataset.furniture
        .filter((f) => f.zoneId === z.id)
        .reduce((s, f) => s + f.actualCost, 0);
      const furnEst = dataset.furniture
        .filter((f) => f.zoneId === z.id)
        .reduce((s, f) => s + f.estimatedCost, 0);
      const renAct = dataset.renovations
        .filter((r) => r.zoneId === z.id)
        .reduce((s, r) => s + r.actualCost, 0);
      return [
        z.id,
        z.name,
        z.category,
        z.areaM2,
        z.shapeType,
        furnEst,
        furnAct,
        renAct,
        Math.round(e.annualKwh),
      ];
    });

    setExportPayload(
      buildModuleExport(
        'Planimetria Interattiva e Stanze',
        'planimetria-stanze',
        {
          zone: dataset.zones,
          arredo: dataset.furniture,
          ristrutturazioni: dataset.renovations,
          note: dataset.comments,
        },
        [
          'ID Zona',
          'Nome',
          'Categoria',
          'Superficie m2',
          'Forma',
          'Arredo Stimato',
          'Arredo Effettivo',
          'Lavori Effettivi',
          'Stima kWh Annui',
        ],
        rows,
        'Analizza i dati stanza per stanza della nostra planimetria: spese di arredo stimate ed effettive, avanzamento lavori, consumi energetici stimati e note narrative. Segnala eventuali sforamenti di budget e le prossime azioni prioritarie.'
      )
    );
  };

  const handleFinancialsExport = () => {
    const ledger = buildUnifiedLedger(dataset);
    setExportPayload(
      buildModuleExport(
        'Registro Spese, Acquisto e Rateizzazioni',
        'registro-finanziario',
        {
          valuta: dataset.config.currency,
          acquistoESpeseGenerali: dataset.financials,
          registroUnificato: ledger,
        },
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
          r.installmentMonthly,
          r.installmentRemainingAmount,
        ]),
        'Analizza i costi di acquisto immobile, l’equilibrio delle fonti di finanziamento tra i comproprietari e le rate mensili sovrapposte. Suggerisci come ottimizzare il flusso di cassa.'
      )
    );
  };

  const handleMortgageExport = () => {
    const m = dataset.mortgages[0];
    const schedule = m ? computeMortgageSchedule(m) : null;
    setExportPayload(
      buildModuleExport(
        'Mutuo e Piano di Ammortamento',
        'piano-mutuo',
        { mutuo: m || null, ammortamento: schedule },
        [
          'Anno',
          'Anno Solare',
          'Quota Capitale',
          'Quota Interessi',
          'Totale Annuo',
          'Debito Residuo',
        ],
        (schedule?.yearlySchedule || []).map((row) => [
          row.year,
          row.calendarYear,
          Math.round(row.principalPaid),
          Math.round(row.interestPaid),
          Math.round(row.totalPaid),
          Math.round(row.endingBalance),
        ]),
        'Valuta le condizioni del nostro mutuo e il piano di ammortamento. Simula possibili scenari di surroga o estinzione anticipata parziale.'
      )
    );
  };

  const handleDocumentsExport = () => {
    setExportPayload(
      buildModuleExport(
        'Indice Archivio Documenti Casa',
        'archivio-documenti',
        dataset.documents,
        ['ID', 'Categoria', 'Titolo', 'Data', 'ID Zona', 'URL Drive', 'Caricato Da', 'Note'],
        dataset.documents.map((d) => [
          d.id,
          d.category,
          d.title,
          d.documentDate,
          d.zoneId,
          d.driveUrl,
          d.uploadedBy,
          d.notes,
        ]),
        'Controlla il nostro archivio documenti e segnala eventuali atti, certificazioni, garanzie o ricevute fiscali importanti che potrebbero mancare.'
      )
    );
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenGlobalExport={handleGlobalExport}
    >
      {activeTab === 'floorplan' && (
        <FloorPlanHub
          onExportZone={handleZoneExport}
          onExportAllRooms={handleFloorPlanModuleExport}
        />
      )}
      {activeTab === 'financials' && (
        <FinancialsModule onExportFinancials={handleFinancialsExport} />
      )}
      {activeTab === 'mortgage' && <MortgageModule onExportMortgage={handleMortgageExport} />}
      {activeTab === 'documents' && <DocumentsModule onExportDocuments={handleDocumentsExport} />}
      {activeTab === 'settings' && <SettingsModule />}

      <AiExportModal payload={exportPayload} onClose={() => setExportPayload(null)} />
    </AppShell>
  );
};

export const App: React.FC = () => (
  <ThemeProvider>
    <HomeDataProvider>
      <HomeManagerApp />
    </HomeDataProvider>
  </ThemeProvider>
);

export default App;
