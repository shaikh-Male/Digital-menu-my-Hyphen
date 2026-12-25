import { ChangeEvent, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { StoreConfig, validateStoreConfig } from '../../data/store';

interface AdminBackupTabProps {
  config: StoreConfig;
  onImportConfig: (next: StoreConfig) => void;
  onResetDefaults: () => void;
  onNotify: (message: string) => void;
}

export function AdminBackupTab({
  config,
  onImportConfig,
  onResetDefaults,
  onNotify,
}: AdminBackupTabProps) {
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.branding.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'restaurant'}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup JSON downloaded');
  };

  const applyJsonText = (raw: string) => {
    setImportError('');
    try {
      const parsed = JSON.parse(raw);
      const result = validateStoreConfig(parsed);
      if (!result.valid || !result.config) {
        setImportError(result.error || 'Invalid backup format.');
        return;
      }
      onImportConfig(result.config);
      setImportText('');
      onNotify('Store configuration imported');
    } catch {
      setImportError('Invalid JSON syntax. Please check the file or pasted text.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyJsonText(reader.result);
      }
    };
    reader.onerror = () => setImportError('Failed to read JSON file.');
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-6 animate-surface-in">
      <div>
        <h1 className="type-headline-lg text-on-surface">Backup &amp; Reset</h1>
        <p className="type-body-md text-on-surface-variant mt-1">
          Changes save locally in this browser. Export a JSON copy to back up your menu or move it to another device.
        </p>
      </div>

      {/* Export */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="type-title-md text-on-surface">Export Store Backup</h2>
          <p className="font-label text-[12px] text-on-surface-variant mt-1 tabular-nums">
            Includes branding, WhatsApp number, fees, {config.categories.length} categories, and{' '}
            {config.menuItems.length} dishes.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Download JSON
        </button>
      </section>

      {/* Import */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="type-title-md text-on-surface">Import Store Backup</h2>
            <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
              Upload a previously exported JSON file or paste JSON below.
            </p>
          </div>
          <label className="min-h-[38px] px-4 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4" aria-hidden="true" />
            Choose JSON File
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <textarea
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            if (importError) setImportError('');
          }}
          rows={6}
          placeholder='{"branding": {"brand": "..."}, ...}'
          aria-label="Paste backup JSON"
          className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[12px] text-on-surface focus:outline-none focus:border-primary"
        />

        {importError && (
          <p role="alert" className="font-label text-[12px] text-error">
            {importError}
          </p>
        )}

        <div>
          <button
            type="button"
            disabled={!importText.trim()}
            onClick={() => applyJsonText(importText)}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-on-surface text-surface font-label text-[13px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Apply Pasted JSON
          </button>
        </div>
      </section>

      {/* Reset */}
      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-5 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="type-title-md text-on-surface">Reset to Default Menu</h2>
            <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
              Restores the original Ember &amp; Bun branding, dishes, prices, and fees. Order history is kept.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-error/40 text-error font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-error-soft transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset Defaults
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-outline-variant font-label text-[12px] font-medium text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  onNotify('Restored default menu and settings');
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-error text-on-error font-label text-[12px] font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
