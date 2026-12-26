import { useState } from 'react';
import { Check, Download, Leaf, RotateCcw, Upload } from 'lucide-react';
import { THEME_IDS, THEMES } from '../constants/osConstants';
import { useOSStore } from '../store/useOSStore';

export function SettingsApp() {
  const {
    theme,
    setTheme,
    ecoMode,
    toggleEcoMode,
    resetLayout,
    exportBackupJson,
    importBackupJson,
  } = useOSStore();

  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleExport = () => {
    const json = exportBackupJson();
    setBackupText(json);
    setFeedback({ ok: true, message: 'Exported current SxnOS state snapshot to the JSON box.' });
  };

  const handleImport = () => {
    if (!backupText.trim()) {
      setFeedback({ ok: false, message: 'Paste a valid SxnOS JSON backup first.' });
      return;
    }
    const result = importBackupJson(backupText);
    setFeedback(result);
  };

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-5">
      {/* Aurora Theme Switcher */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Aurora Theme</h2>
          <p className="text-xs text-slate-400">
            Persisted automatically in localStorage across reloads.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {THEME_IDS.map((themeId) => {
            const def = THEMES[themeId];
            const isSelected = theme === themeId;
            return (
              <button
                key={themeId}
                type="button"
                data-testid={`theme-btn-${themeId}`}
                aria-pressed={isSelected}
                onClick={() => setTheme(themeId)}
                className={`sxn-pressable flex flex-col gap-2 p-2.5 rounded-xl border text-left min-w-0 ${
                  isSelected
                    ? 'bg-sky-500/18 border-sky-300/60 ring-1 ring-sky-300/35'
                    : 'bg-slate-900/45 border-sky-100/12 hover:bg-slate-800/60'
                }`}
              >
                <div
                  className="h-12 w-full rounded-lg border border-white/15 relative flex items-center justify-end p-2"
                  style={{ background: def.swatch }}
                >
                  {isSelected ? (
                    <span className="w-5 h-5 rounded-full bg-slate-950/70 text-sky-200 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">{def.name}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-2">{def.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Eco / Performance Mode & Window Reset */}
      <section className="rounded-xl p-3.5 bg-slate-900/45 border border-sky-100/12 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-200 shrink-0 mt-0.5">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-slate-100">Eco / Performance Mode</h3>
              <p className="text-xs text-slate-400">
                Pauses Aurora canvas animation and drops glass blur to 0px for low-RAM devices.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ecoMode}
            data-testid="settings-eco-toggle"
            aria-label="Toggle Eco / Performance Mode"
            onClick={toggleEcoMode}
            className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors ${
              ecoMode
                ? 'bg-emerald-500/80 border-emerald-300/60'
                : 'bg-slate-700/80 border-slate-500/50'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                ecoMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="h-px bg-sky-100/10" />

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-slate-100">Reset Workspace Layout</h3>
            <p className="text-xs text-slate-400">
              Restores default window positions and clears minimized stack.
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-reset-btn"
            onClick={resetLayout}
            className="sxn-pressable shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-sky-100/15 text-xs font-medium text-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Windows
          </button>
        </div>
      </section>

      {/* JSON Backup Export / Import */}
      <section className="rounded-xl p-3.5 bg-slate-900/45 border border-sky-100/12 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">JSON Backup & Restore</h3>
            <p className="text-xs text-slate-400">
              Export or restore theme, Eco Mode, and window state locally.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="settings-export-btn"
              onClick={handleExport}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-xs font-medium text-sky-100"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              data-testid="settings-import-btn"
              onClick={handleImport}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-sky-100/15 text-xs font-medium text-slate-100"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import JSON
            </button>
          </div>
        </div>

        <textarea
          value={backupText}
          onChange={(e) => setBackupText(e.target.value)}
          data-testid="settings-import-textarea"
          rows={5}
          spellCheck={false}
          placeholder='Click "Export JSON" or paste a backup JSON payload here...'
          className="w-full rounded-lg bg-slate-950/75 border border-slate-700/70 px-3 py-2 text-xs font-mono text-slate-200 placeholder:text-slate-500 resize-y"
        />

        {feedback ? (
          <p
            role="status"
            data-testid="settings-backup-feedback"
            className={`text-xs rounded-lg px-3 py-2 border ${
              feedback.ok
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-100'
            }`}
          >
            {feedback.message}
          </p>
        ) : null}
      </section>
    </div>
  );
}
