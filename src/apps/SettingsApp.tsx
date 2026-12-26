import { useRef, useState, type ChangeEvent } from 'react';
import {
  Activity,
  Box,
  Check,
  Download,
  ImagePlus,
  Leaf,
  Pin,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SquircleIcon } from '../components/os/AppIcon';
import {
  CORE_3D_IDS,
  CORES_3D,
  MAX_PINNED_DOCK_APPS,
  MOBILE_MAX_DOCK_APPS,
  THEME_IDS,
  THEMES,
  WALLPAPER_MAX_BYTES,
  WALLPAPER_MAX_WIDTH,
} from '../constants/osConstants';
import { APPS_REGISTRY, DEFAULT_WEB_APPS } from '../registry/appsRegistry';
import { useOSStore } from '../store/useOSStore';

async function compressWallpaperFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
      } catch {
        const img = await loadHtmlImage(objectUrl);
        sourceWidth = img.naturalWidth || img.width;
        sourceHeight = img.naturalHeight || img.height;
        drawSource = img;
      }
    } else {
      const img = await loadHtmlImage(objectUrl);
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    if (sourceWidth <= 0 || sourceHeight <= 0) {
      throw new Error('ไม่สามารถอ่านขนาดรูปภาพได้');
    }

    const attempts: Array<{ maxW: number; quality: number }> = [
      { maxW: WALLPAPER_MAX_WIDTH, quality: 0.78 },
      { maxW: WALLPAPER_MAX_WIDTH, quality: 0.65 },
      { maxW: 960, quality: 0.56 },
      { maxW: 800, quality: 0.42 },
    ];

    let lastUrl = '';
    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxW / sourceWidth);
      const targetW = Math.max(1, Math.round(sourceWidth * scale));
      const targetH = Math.max(1, Math.round(sourceHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('ไม่สามารถสร้าง Canvas สำหรับบีบอัดภาพได้');

      ctx.fillStyle = '#070d24';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(drawSource, 0, 0, targetW, targetH);

      lastUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (lastUrl.length <= WALLPAPER_MAX_BYTES) {
        if ('close' in drawSource && typeof drawSource.close === 'function') {
          drawSource.close();
        }
        return lastUrl;
      }
    }

    if ('close' in drawSource && typeof drawSource.close === 'function') {
      drawSource.close();
    }
    throw new Error('ขนาดภาพใหญ่เกินไปหลังบีบอัด (เกิน 350 KB)');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ไม่สามารถโหลดไฟล์รูปภาพได้'));
    img.src = src;
  });
}

export function SettingsApp() {
  const {
    theme,
    setTheme,
    ecoMode,
    toggleEcoMode,
    uiSfxEnabled,
    toggleUiSfx,
    active3DCore,
    setActive3DCore,
    backdrop3DEnabled,
    toggleBackdrop3D,
    customWallpaper,
    setCustomWallpaper,
    clearCustomWallpaper,
    pinnedDockIds,
    toggleDockPin,
    resetPinnedDock,
    customApps,
    resetLayout,
    openApp,
    exportBackupJson,
    importBackupJson,
  } = useOSStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupText, setBackupText] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [wallpaperStatus, setWallpaperStatus] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [dockFeedback, setDockFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isProcessingWallpaper, setIsProcessingWallpaper] = useState(false);

  const handleWallpaperChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setWallpaperStatus({ ok: false, message: 'กรุณาเลือกไฟล์รูปภาพ (PNG, JPG, WebP)' });
      return;
    }

    setIsProcessingWallpaper(true);
    setWallpaperStatus(null);
    try {
      const compressed = await compressWallpaperFile(file);
      const result = setCustomWallpaper(compressed);
      setWallpaperStatus({
        ok: result.ok,
        message: result.ok
          ? `${result.message} (${Math.round(compressed.length / 1024)} KB · พักพื้นหลังออโรร่าอัตโนมัติ)`
          : result.message,
      });
    } catch (err) {
      setWallpaperStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้',
      });
    } finally {
      setIsProcessingWallpaper(false);
    }
  };

  const handleResetWallpaper = () => {
    clearCustomWallpaper();
    setWallpaperStatus({ ok: true, message: 'กลับไปใช้พื้นหลังออโรร่าแล้ว' });
  };

  const handleTogglePin = (appId: string) => {
    const res = toggleDockPin(appId);
    if (res.message) {
      setDockFeedback({ ok: res.ok, message: res.message });
    }
  };

  const handleExport = () => {
    const json = exportBackupJson();
    setBackupText(json);
    setFeedback({
      ok: true,
      message:
        'ส่งออกข้อมูลธีม แกน 3 มิติ โหมดประหยัด เสียง UI Dock เว็บแอป โน้ต โฟกัส และสถิติเกมอาร์เคดเป็น JSON เรียบร้อยแล้ว',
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

  const allPinnableApps = [...APPS_REGISTRY, ...DEFAULT_WEB_APPS, ...customApps];
  const is3DBlockedByMode = ecoMode || Boolean(customWallpaper);

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-4">
      {/* 3D Holographic Core Selector & Toggle */}
      <section className="sxn-glass-card rounded-2xl p-4 space-y-3" data-testid="settings-3d-section">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-cyan-400/20 border border-cyan-200/35 flex items-center justify-center text-cyan-100 shrink-0 mt-0.5">
              <Box className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">เปิดฉากหลัง 3 มิติ</h2>
              <p className="text-xs text-slate-200/75">
                {ecoMode
                  ? 'พักฉากหลัง 3 มิติอัตโนมัติขณะเปิดโหมดประหยัดพลังงาน'
                  : customWallpaper
                    ? 'พักฉากหลัง 3 มิติอัตโนมัติขณะใช้งานภาพพื้นหลังกำหนดเอง'
                    : 'เลือกโมเดลโฮโลแกรม 3 มิติแบบเรียลไทม์ (จำกัด 1 WebGL Context เพื่อประหยัด RAM)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={backdrop3DEnabled && !is3DBlockedByMode}
            disabled={is3DBlockedByMode}
            data-testid="settings-3d-toggle"
            aria-label="เปิดฉากหลัง 3 มิติ"
            onClick={toggleBackdrop3D}
            className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
              backdrop3DEnabled && !is3DBlockedByMode
                ? 'bg-cyan-400/85 border-cyan-200/70'
                : 'bg-white/15 border-white/25'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                backdrop3DEnabled && !is3DBlockedByMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {CORE_3D_IDS.map((coreId) => {
            const def = CORES_3D[coreId];
            const isSelected = active3DCore === coreId;
            return (
              <button
                key={coreId}
                type="button"
                data-testid={`settings-core-${coreId}`}
                aria-pressed={isSelected}
                onClick={() => setActive3DCore(coreId)}
                className={`sxn-pressable flex flex-col gap-1.5 p-2.5 rounded-xl border text-left min-w-0 ${
                  isSelected
                    ? 'bg-cyan-400/20 border-cyan-200/60 ring-1 ring-cyan-200/35'
                    : 'bg-white/5 border-white/15 hover:bg-white/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${def.primaryHex}66, ${def.secondaryHex}66)`,
                    }}
                  >
                    {def.code}
                  </span>
                  {isSelected ? <Check className="w-3.5 h-3.5 text-cyan-200" aria-hidden="true" /> : null}
                </div>
                <div className="text-xs font-semibold text-white truncate">{def.name}</div>
                <div className="text-[11px] text-slate-200/70 line-clamp-2">{def.tagline}</div>
              </button>
            );
          })}
        </div>
      </section>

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
                    : 'bg-white/10 border-white/15 hover:bg-white/15'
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

      {/* Custom Photo Wallpaper */}
      <section className="sxn-glass-card rounded-2xl p-4 space-y-3" data-testid="settings-wallpaper-section">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">ภาพพื้นหลังกำหนดเอง</h3>
            <p className="text-xs text-slate-200/70">
              ย่อและบีบอัดอัตโนมัติ (≤ 1280px, ≤ 350 KB) พร้อมพักแคนวาสออโรร่าและ 3 มิติเพื่อลดการใช้ RAM
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              data-testid="wallpaper-file-input"
              onChange={handleWallpaperChange}
              className="hidden"
            />
            <button
              type="button"
              data-testid="wallpaper-upload-btn"
              disabled={isProcessingWallpaper}
              onClick={() => fileInputRef.current?.click()}
              className="sxn-pressable inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/45 text-xs font-semibold text-white disabled:opacity-60"
            >
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isProcessingWallpaper ? 'กำลังบีบอัด...' : 'อัปโหลดภาพพื้นหลัง'}</span>
            </button>

            {customWallpaper ? (
              <button
                type="button"
                data-testid="wallpaper-reset-btn"
                onClick={handleResetWallpaper}
                className="sxn-pressable inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-200" aria-hidden="true" />
                <span>กลับไปใช้พื้นหลังออโรร่า</span>
              </button>
            ) : null}
          </div>
        </div>

        {customWallpaper ? (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-950/35 border border-white/15">
            <img
              src={customWallpaper}
              alt="ตัวอย่างภาพพื้นหลังกำหนดเอง"
              className="w-20 h-12 rounded-lg object-cover border border-white/20 shrink-0"
            />
            <div className="text-xs text-slate-200/85 min-w-0">
              <div className="font-medium text-white">กำลังใช้งานภาพพื้นหลังกำหนดเอง</div>
              <div className="text-[11px] text-emerald-200">
                ขนาด {Math.round(customWallpaper.length / 1024)} KB · แคนวาสออโรร่าถูกพักไว้
              </div>
            </div>
          </div>
        ) : null}

        {wallpaperStatus ? (
          <p
            role="status"
            data-testid="wallpaper-status"
            className={`text-xs rounded-xl px-3 py-2 border ${
              wallpaperStatus.ok
                ? 'bg-emerald-500/20 border-emerald-300/35 text-emerald-50'
                : 'bg-rose-500/20 border-rose-300/35 text-rose-50'
            }`}
          >
            {wallpaperStatus.message}
          </p>
        ) : null}
      </section>

      {/* Customizable Dock Pinning */}
      <section className="sxn-glass-card rounded-2xl p-4 space-y-3" data-testid="settings-dock-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">ปรับแต่ง Dock</h3>
            <p className="text-xs text-slate-200/70">
              ปักหมุดแล้ว {pinnedDockIds.length}/{MAX_PINNED_DOCK_APPS} แอป · บน iPhone จะแสดง {MOBILE_MAX_DOCK_APPS} แอปแรกอัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            data-testid="dock-reset-btn"
            onClick={() => {
              resetPinnedDock();
              setDockFeedback({ ok: true, message: 'คืนค่า Dock เริ่มต้นแล้ว' });
            }}
            className="sxn-pressable inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {allPinnableApps.map((app) => {
            const isPinned = pinnedDockIds.includes(app.id);
            return (
              <div
                key={app.id}
                className={`flex items-center justify-between gap-2.5 p-2 rounded-xl border ${
                  isPinned ? 'bg-cyan-400/15 border-cyan-200/35' : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SquircleIcon
                    name={app.iconName}
                    gradient={app.accentGradient}
                    glowColor={app.glowColor}
                    sizeClass="w-8 h-8 rounded-[10px]"
                    iconClass="w-4 h-4"
                  />
                  <span className="text-xs font-medium text-white truncate">{app.title}</span>
                </div>

                <button
                  type="button"
                  data-testid={`dock-pin-toggle-${app.id}`}
                  aria-pressed={isPinned}
                  onClick={() => handleTogglePin(app.id)}
                  className={`sxn-pressable inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full text-[11px] font-medium border shrink-0 ${
                    isPinned
                      ? 'bg-cyan-400/30 border-cyan-200/50 text-cyan-50'
                      : 'bg-white/10 hover:bg-white/20 border-white/20 text-slate-200'
                  }`}
                >
                  <Pin className="w-3 h-3" aria-hidden="true" />
                  <span>{isPinned ? 'ปักหมุดแล้ว' : 'ปักหมุด'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {dockFeedback ? (
          <p
            role="status"
            data-testid="dock-pin-feedback"
            className={`text-xs rounded-xl px-3 py-2 border ${
              dockFeedback.ok
                ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-50'
                : 'bg-amber-500/20 border-amber-300/35 text-amber-50'
            }`}
          >
            {dockFeedback.message}
          </p>
        ) : null}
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
                เสียงสัมผัสเบาๆ สไตล์ VisionOS เสียงโฟกัส และเสียงเกมนีออนอาร์เคด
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
              รวมธีม โหมดประหยัด เสียง UI Dock เว็บแอป โน้ต โฟกัส และสถิติเกมอาร์เคด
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
