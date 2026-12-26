import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  Gamepad2,
  Headphones,
  Leaf,
  Palette,
  PenTool,
  RotateCcw,
  Search,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THEME_IDS, THEMES } from '../../constants/osConstants';
import { APPS_REGISTRY, DEFAULT_WEB_APPS } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { audioEngine, useAudioEngine } from '../../utils/audioEngine';
import { SquircleIcon } from './AppIcon';

interface SpotlightItem {
  id: string;
  label: string;
  subtitle: string;
  keywords?: string;
  group: 'แอป' | 'คำสั่ง';
  action: () => void;
  icon: JSX.Element;
}

export function SpotlightModal() {
  const {
    spotlightOpen,
    setSpotlightOpen,
    openApp,
    ecoMode,
    toggleEcoMode,
    uiSfxEnabled,
    toggleUiSfx,
    setTheme,
    resetLayout,
    customApps,
  } = useOSStore();
  const audio = useAudioEngine();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (spotlightOpen && !dialog.open) {
      setQuery('');
      setSelectedIndex(0);
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!spotlightOpen && dialog.open) {
      dialog.close();
    }
  }, [spotlightOpen]);

  // Safari fallback for closedby="any" light dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      if (!dialog.open) return;
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dialog.open && pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const items = useMemo<SpotlightItem[]>(() => {
    const allApps = [...APPS_REGISTRY, ...DEFAULT_WEB_APPS, ...customApps];
    const appItems: SpotlightItem[] = allApps.map((app) => ({
      id: `app-${app.id}`,
      label: app.title,
      subtitle: app.url ? app.url : app.shortTitle,
      keywords: `${app.id} ${app.category}`,
      group: 'แอป',
      action: () => openApp(app.id),
      icon: (
        <SquircleIcon
          name={app.iconName}
          gradient={app.accentGradient}
          glowColor={app.glowColor}
          sizeClass="w-8 h-8 rounded-[10px]"
          iconClass="w-4 h-4"
        />
      ),
    }));

    const actionItems: SpotlightItem[] = [
      {
        id: 'action-play-arcade',
        label: 'เล่นเกม นีออนอาร์เคด',
        subtitle: 'เปิดเกมบินหลบอุปสรรค 60 FPS พร้อมคลื่นโนวา',
        keywords: 'เกม neon arcade game play',
        group: 'คำสั่ง',
        action: () => openApp('arcade'),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-fuchsia-500/24 border border-fuchsia-300/40 flex items-center justify-center text-fuchsia-100 shrink-0">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      {
        id: 'action-start-focus',
        label: 'เริ่มจับเวลาโฟกัส (Pomodoro)',
        subtitle: 'เปิดแอปโฟกัส พร้อมรายการงานวันนี้และเพลงสเปเชียล',
        keywords: 'โฟกัส focus pomodoro timer todo งาน',
        group: 'คำสั่ง',
        action: () => openApp('focus'),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-amber-500/24 border border-amber-300/40 flex items-center justify-center text-amber-100 shrink-0">
            <Timer className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      {
        id: 'action-open-sketch',
        label: 'เปิดไวท์บอร์ดกระจก',
        subtitle: 'วาดภาพ จดไอเดียด้วยนิ้วหรือ Apple Pencil แล้วบันทึก PNG',
        keywords: 'ไวท์บอร์ด วาดรูป sketch whiteboard draw',
        group: 'คำสั่ง',
        action: () => openApp('sketch'),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-violet-500/24 border border-violet-300/40 flex items-center justify-center text-violet-100 shrink-0">
            <PenTool className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      {
        id: 'action-music-toggle',
        label: audio.isPlaying ? 'หยุดเพลงสเปเชียล' : 'เล่นเพลงสเปเชียล',
        subtitle: `เล่น/หยุด เพลงสเปเชียล — ${audio.track.title}`,
        keywords: 'เล่น/หยุด เพลงสเปเชียล music play pause audio',
        group: 'คำสั่ง',
        action: () => audioEngine.togglePlay(),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-indigo-400/24 border border-indigo-200/40 flex items-center justify-center text-indigo-100 shrink-0">
            <Headphones className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      {
        id: 'action-eco',
        label: 'สลับโหมดประหยัดพลังงาน',
        subtitle: ecoMode
          ? 'สถานะ: เปิด — แตะเพื่อคืนค่าแสงเหนือและกระจก'
          : 'สถานะ: ปิด — แตะเพื่อพักพื้นหลังและลดเบลอเป็น 0px',
        keywords: 'เปิด ปิด โหมดประหยัด พลังงาน eco mode',
        group: 'คำสั่ง',
        action: () => toggleEcoMode(),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-emerald-400/22 border border-emerald-200/35 flex items-center justify-center text-emerald-100 shrink-0">
            <Leaf className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      {
        id: 'action-sfx',
        label: 'เปิด/ปิด เสียง UI',
        subtitle: uiSfxEnabled
          ? 'เสียง UI: เปิด — แตะเพื่อปิดเสียงสัมผัสและเสียงเกม'
          : 'เสียง UI: ปิด — แตะเพื่อเปิดเสียงสัมผัสสไตล์ VisionOS',
        keywords: 'เปิด ปิด เสียง UI sfx mute unmute sound',
        group: 'คำสั่ง',
        action: () => toggleUiSfx(),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-cyan-400/22 border border-cyan-200/40 flex items-center justify-center text-cyan-100 shrink-0">
            {uiSfxEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        ),
      },
      ...THEME_IDS.map((themeId) => ({
        id: `action-theme-${themeId}`,
        label: `เปลี่ยนธีม: ${THEMES[themeId].name}`,
        subtitle: THEMES[themeId].tagline,
        keywords: `เปลี่ยนธีม theme ${themeId}`,
        group: 'คำสั่ง' as const,
        action: () => setTheme(themeId),
        icon: (
          <span
            className="w-8 h-8 rounded-[10px] border border-white/30 flex items-center justify-center text-white shrink-0"
            style={{ background: THEMES[themeId].swatch }}
          >
            <Palette className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      })),
      {
        id: 'action-reset',
        label: 'รีเซ็ตหน้าต่างทั้งหมด',
        subtitle: 'ปิดหน้าต่างและกลับสู่หน้าหลัก SxnOS',
        keywords: 'reset layout windows',
        group: 'คำสั่ง',
        action: () => resetLayout(),
        icon: (
          <span className="w-8 h-8 rounded-[10px] bg-cyan-400/22 border border-cyan-200/35 flex items-center justify-center text-cyan-100 shrink-0">
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
    ];

    const normalized = query.trim().toLowerCase();
    const all = [...appItems, ...actionItems];
    if (!normalized) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(normalized) ||
        item.subtitle.toLowerCase().includes(normalized) ||
        (item.keywords ? item.keywords.toLowerCase().includes(normalized) : false)
    );
  }, [
    query,
    audio.isPlaying,
    audio.track.title,
    ecoMode,
    uiSfxEnabled,
    openApp,
    toggleEcoMode,
    toggleUiSfx,
    setTheme,
    resetLayout,
    customApps,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const runItem = (item: SpotlightItem) => {
    item.action();
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      id="sxnos-spotlight"
      aria-labelledby="spotlight-heading"
      {...({ closedby: 'any' } as Record<string, string>)}
      data-testid="spotlight-dialog"
      onClose={(event) => {
        event.currentTarget.returnValue = '';
        setSpotlightOpen(false);
      }}
      className="sxn-spotlight-dialog sxn-glass-strong m-auto mt-[12vh] w-[min(92vw,540px)] max-w-[540px] rounded-[26px] p-0 text-white overflow-hidden"
    >
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/14">
        <h2 id="spotlight-heading" className="sr-only">
          ค้นหาใน SxnOS
        </h2>
        <Search className="w-5 h-5 text-cyan-200 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          autoFocus
          value={query}
          data-testid="spotlight-input"
          placeholder="ค้นหาแอป เว็บโปรเจกต์ ธีม หรือคำสั่ง..."
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSelectedIndex((prev) =>
                items.length ? (prev - 1 + items.length) % items.length : 0
              );
            } else if (e.key === 'Enter' && items[selectedIndex]) {
              e.preventDefault();
              runItem(items[selectedIndex]);
            }
          }}
          className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-slate-200/50 focus:outline-none"
        />
        <form method="dialog" className="shrink-0">
          <button
            type="submit"
            value="close"
            aria-label="ปิดหน้าต่างค้นหา"
            className="sxn-pressable w-8 h-8 rounded-full flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/16"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="sxn-scroll max-h-[56vh] p-2 space-y-1">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-slate-200/70">
            ไม่พบผลลัพธ์สำหรับ &ldquo;{query}&rdquo;
          </div>
        ) : (
          items.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`spotlight-item-${item.id}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => runItem(item)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left border transition-colors ${
                  isSelected
                    ? 'bg-white/20 border-cyan-200/40 text-white'
                    : 'bg-transparent border-transparent text-slate-100 hover:bg-white/12'
                }`}
              >
                {item.icon}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{item.label}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/12 text-slate-200/85 shrink-0">
                      {item.group}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200/65 truncate">{item.subtitle}</p>
                </div>
                {isSelected ? (
                  <CornerDownLeft className="w-4 h-4 text-cyan-200 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </dialog>
  );
}
