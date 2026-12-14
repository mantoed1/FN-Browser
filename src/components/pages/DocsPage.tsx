import { useState } from 'react';
import { Check } from 'lucide-react';

interface DocsPageProps {
  noteContent: string;
  onSaveNote: (content: string) => void;
}

export function DocsPage({ noteContent, onSaveNote }: DocsPageProps) {
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
            FN Docs — Laporan Kinerja Q4
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tab kerja ringan (~44 MB RAM) · Ideal diuji bersamaan dengan video Picture-in-Picture YouTube
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{savedNotice ? 'Tersimpan' : 'Simpan Catatan'}</span>
        </button>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="fn-docs-editor"
          className="block text-xs font-medium text-slate-600 dark:text-slate-400"
        >
          Isi Dokumen Kerja (tersimpan otomatis di penyimpanan lokal)
        </label>
        <textarea
          id="fn-docs-editor"
          rows={14}
          value={noteContent}
          onChange={(e) => onSaveNote(e.target.value)}
          className="w-full p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-sky-600"
        />
      </div>
    </div>
  );
}
