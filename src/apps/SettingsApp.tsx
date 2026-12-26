import { useState } from 'react';
import { Activity, Check, Download, Leaf, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
import { THEME_IDS, THEMES } from '../constants/osConstants';
import { useOSStore } from '../store/useOSStore';

export function SettingsApp() {
  const {
    theme,
    setTheme,
    ecoMode,
    toggleEcoMode,
    uiSfxEnabled,
    toggleUiSfx,
    resetLayout,
    openApp,
    exportBackupJson,
    importBackupJson,
  } = useOSStore();

  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleExport = () => {
    const json = exportBackupJson();
    setBackupText(json);
    setFeedback({
      ok: true,
      message: 'ส่งออกข้อมูลธีม โหมดประหยัด เสียง UI เว็บแอป โน้ต และสถิติเกมอาร์เคดเป็น JSON เรียบร้อยแล้ว',
    });
  };

  const handleImport = () => {
    if (!backupText.trim()) {
      setFeedback({ ok: false, message: 'กรุณาวางข้อมูล JSON ที่ต้องการกู้คืนก่อน' });
      return;
    }
    const result = importBackupJson(backupText);
    setFeedback(result);
  };

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-4">
      {/* Aurora Theme Switcher */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-sm font-semibold text-white">ธีมแสงเหนือ</h2>
          <p className="text-xs text-slate-200/75">
            บันทึกอัตโนมัติในเครื่องและเปลี่ยนบรรยากาศทั่วทั้ง SxnOS ทันที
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
                className={`sxn-pressable flex flex-col gap-2 p-2.5 rounded-2xl border text-left min-w-0 ${
                  isSelected
                    ? 'bg-white/20 border-cyan-200/60 ring-1 ring-cyan-200/35'
                    : 'bg-white/8 border-white/15 hover:bg-white/14'
                }`}
              >
                <div
                  className="h-12 w-full rounded-xl border border-white/20 relative flex items-center justify-end p-2"
                  style={{ background: def.swatch }}
                >
                  {isSelected ? (
                    <span className="w-5 h-5 rounded-full bg-slate-950/75 text-cyan-200 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{def.name}</div>
                  <div className="text-[11px] text-slate-200/70 line-clamp-1">{def.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Eco Mode, UI SFX, Reset & System Monitor shortcut */}
      <section className="sxn-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-200/35 flex items-center justify-center text-emerald-100 shrink-0 mt-0.5">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-white">โหมดประหยัดพลังงาน</h3>
              <p className="text-xs text-slate-200/70">
                พักพื้นหลังแสงเหนือและลดเอฟเฟกต์กระจกเพื่อความลื่นไหลสูงสุด
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ecoMode}
            data-testid="settings-eco-toggle"
            aria-label="สลับโหมดประหยัดพลังงาน"
            onClick={toggleEcoMode}
            className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors ${
              ecoMode
                ? 'bg-emerald-400/85 border-emerald-200/70'
                : 'bg-white/15 border-white/25'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                ecoMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="h-px bg-white/12" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-cyan-400/20 border border-cyan-200/35 flex items-center justify-center text-cyan-100 shrink-0 mt-0.5">
              {uiSfxEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-white">เสียง UI</h3>
              <p className="text-xs text-slate-200/70">
                เสียงสัมผัสเบาๆ สไตล์ VisionOS และเสียงเกมนีออนอาร์เคด
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={uiSfxEnabled}
            data-testid="settings-sfx-toggle"
            aria-label="สลับเสียง UI"
            onClick={toggleUiSfx}
            className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors ${
              uiSfxEnabled
                ? 'bg-cyan-400/85 border-cyan-200/70'
                : 'bg-white/15 border-white/25'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                uiSfxEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="h-px bg-white/12" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-white">รีเซ็ตหน้าต่าง</h3>
            <p className="text-xs text-slate-200/70">ปิดหน้าต่างทั้งหมดเพื่อกลับสู่หน้าหลัก</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="settings-open-monitor"
              onClick={() => openApp('system-monitor')}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-white/12 hover:bg-white/22 border border-white/22 text-xs font-medium text-white"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ข้อมูลระบบ</span>
            </button>
            <button
              type="button"
              data-testid="settings-reset-btn"
              onClick={resetLayout}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-white/12 hover:bg-white/22 border border-white/22 text-xs font-medium text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>รีเซ็ต</span>
            </button>
          </div>
        </div>
      </section>

      {/* JSON Backup Export / Import */}
      <section className="sxn-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">สำรอง / กู้คืนข้อมูล</h3>
            <p className="text-xs text-slate-200/70">
              รวมธีม โหมดประหยัด เสียง UI เว็บแอป โน้ต และสถิติเกมอาร์เคด
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="settings-export-btn"
              onClick={handleExport}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/40 text-xs font-medium text-white"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>สำรอง JSON</span>
            </button>
            <button
              type="button"
              data-testid="settings-import-btn"
              onClick={handleImport}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full bg-white/14 hover:bg-white/24 border border-white/24 text-xs font-medium text-white"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>กู้คืน</span>
            </button>
          </div>
        </div>

        <textarea
          value={backupText}
          onChange={(e) => setBackupText(e.target.value)}
          data-testid="settings-import-textarea"
          rows={4}
          spellCheck={false}
          placeholder='กด "สำรอง JSON" หรือวางข้อมูล JSON ที่นี่...'
          className="w-full rounded-xl bg-slate-950/45 border border-white/18 px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-300/45 resize-y focus:outline-none focus:border-cyan-300/60"
        />

        {feedback ? (
          <p
            role="status"
            data-testid="settings-backup-feedback"
            className={`text-xs rounded-xl px-3 py-2 border ${
              feedback.ok
                ? 'bg-emerald-500/20 border-emerald-300/35 text-emerald-50'
                : 'bg-rose-500/20 border-rose-300/35 text-rose-50'
            }`}
          >
            {feedback.message}
          </p>
        ) : null}
      </section>
    </div>
  );
}
