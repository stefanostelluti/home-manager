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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1B1917] shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 truncate">
                Esporta per Analisi AI
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                {payload.scopeTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
            aria-label="Chiudi finestra di esportazione"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schede formato */}
        <div className="px-5 sm:px-6 pt-3.5 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800">
          <div className="flex overflow-x-auto no-scrollbar rounded-xl bg-stone-100 dark:bg-stone-900 p-1 gap-1">
            <button
              type="button"
              onClick={() => setFormat('ai')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                format === 'ai'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              Prompt + JSON
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                format === 'json'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <FileJson className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                format === 'csv'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              CSV
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-stone-950 hover:bg-stone-800 dark:hover:bg-white transition cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copiato!' : 'Copia'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              .{fileExtension}
            </button>
          </div>
        </div>

        {/* Anteprima codice */}
        <div className="p-4 sm:p-6 overflow-auto flex-1 bg-stone-50/50 dark:bg-[#141312] pb-safe">
          <pre className="rounded-xl bg-stone-900 dark:bg-black/70 border border-stone-800 text-stone-100 p-4 text-xs leading-relaxed font-mono overflow-x-auto whitespace-pre-wrap break-words max-h-[46vh]">
            {activeContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
