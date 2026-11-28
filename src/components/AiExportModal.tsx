import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Sparkles,
  X,
} from 'lucide-react';
import {
  type AiExportPayload,
  copyToClipboard,
  downloadTextFile,
} from '../utils/exportAi';

interface AiExportModalProps {
  payload: AiExportPayload | null;
  onClose: () => void;
}

type ExportFormat = 'ai' | 'json' | 'csv';

export const AiExportModal: React.FC<AiExportModalProps> = ({ payload, onClose }) => {
  const [format, setFormat] = useState<ExportFormat>('ai');
  const [copied, setCopied] = useState(false);

  if (!payload) return null;

  const activeContent =
    format === 'ai'
      ? payload.aiPromptMarkdown
      : format === 'json'
      ? payload.jsonString
      : payload.csvString;

  const fileExtension = format === 'ai' ? 'md' : format === 'json' ? 'json' : 'csv';
  const mimeType =
    format === 'ai'
      ? 'text/markdown;charset=utf-8'
      : format === 'json'
      ? 'application/json;charset=utf-8'
      : 'text/csv;charset=utf-8';

  const handleCopy = async () => {
    const ok = await copyToClipboard(activeContent);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownload = () => {
    downloadTextFile(`${payload.filenameSlug}.${fileExtension}`, activeContent, mimeType);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-900">Esporta per Analisi AI</h3>
              <p className="text-xs text-stone-500">{payload.scopeTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer"
            aria-label="Chiudi finestra di esportazione"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schede formato */}
        <div className="px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100">
          <div className="inline-flex rounded-xl bg-stone-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setFormat('ai')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                format === 'ai'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              Copia per AI (Prompt + JSON)
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                format === 'json'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <FileJson className="w-3.5 h-3.5 text-sky-700" />
              JSON Pulito
            </button>
            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                format === 'csv'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              Tabella CSV
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copiato!' : 'Copia negli Appunti'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Scarica .{fileExtension}
            </button>
          </div>
        </div>

        {/* Anteprima codice */}
        <div className="p-6 overflow-auto flex-1 bg-stone-50/50">
          <pre className="rounded-xl bg-stone-900 text-stone-100 p-4 text-xs leading-relaxed font-mono overflow-x-auto whitespace-pre-wrap break-words max-h-[50vh]">
            {activeContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
