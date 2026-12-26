import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Leaf, Palette, RotateCcw, Search, X } from 'lucide-react';
import { THEME_IDS, THEMES } from '../../constants/osConstants';
import { APPS_REGISTRY } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';

interface SpotlightItem {
  id: string;
  label: string;
  subtitle: string;
  group: 'Apps' | 'Actions';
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
    setTheme,
    resetLayout,
  } = useOSStore();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Sync native <dialog> showModal() / close() with store state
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

  // Safari fallback for closedby="any" light dismiss (press and release outside dialog bounds)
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
    const appItems: SpotlightItem[] = APPS_REGISTRY.map((app) => ({
      id: `app-${app.id}`,
      label: app.title,
      subtitle: app.description,
      group: 'Apps',
      action: () => openApp(app.id),
      icon: (
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
          style={{ background: app.accentGradient }}
        >
          <AppIcon name={app.iconName} className="w-4 h-4" />
        </span>
      ),
    }));

    const actionItems: SpotlightItem[] = [
      {
        id: 'action-eco',
        label: ecoMode ? 'Disable Eco Mode' : 'Enable Eco Mode',
        subtitle: ecoMode
          ? 'Restore 12px blur and animated Aurora wallpaper'
          : 'Pause Aurora canvas and drop backdrop blur to 0px',
        group: 'Actions',
        action: () => toggleEcoMode(),
        icon: (
          <span className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-200 shrink-0">
            <Leaf className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      },
      ...THEME_IDS.map((themeId) => ({
        id: `action-theme-${themeId}`,
        label: `Theme: ${THEMES[themeId].name}`,
        subtitle: THEMES[themeId].tagline,
        group: 'Actions' as const,
        action: () => setTheme(themeId),
        icon: (
          <span
            className="w-8 h-8 rounded-lg border border-white/25 flex items-center justify-center text-white shrink-0"
            style={{ background: THEMES[themeId].swatch }}
          >
            <Palette className="w-4 h-4" aria-hidden="true" />
          </span>
        ),
      })),
      {
        id: 'action-reset',
        label: 'Reset Window Layout',
        subtitle: 'Close extra windows and re-center About SxnOS',
        group: 'Actions',
        action: () => resetLayout(),
        icon: (
          <span className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-200 shrink-0">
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
        item.subtitle.toLowerCase().includes(normalized)
    );
  }, [query, ecoMode, openApp, toggleEcoMode, setTheme, resetLayout]);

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
      className="sxn-spotlight-dialog sxn-glass-strong m-auto mt-[12vh] w-[min(92vw,540px)] max-w-[540px] rounded-2xl p-0 text-slate-100 border border-sky-200/25 overflow-hidden"
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b border-sky-100/12">
        <h1 id="spotlight-heading" className="sr-only">
          SxnOS Spotlight Search
        </h1>
        <Search className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          autoFocus
          value={query}
          data-testid="spotlight-input"
          placeholder="Search apps, themes, or OS actions..."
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
          className="flex-1 min-w-0 bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />
        <form method="dialog" className="shrink-0">
          <button
            type="submit"
            value="close"
            aria-label="Close Spotlight"
            className="sxn-pressable w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-200/15"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="sxn-scroll max-h-[56vh] p-2 space-y-1">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-slate-400">
            No matching apps or actions for &ldquo;{query}&rdquo;.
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left border transition-colors ${
                  isSelected
                    ? 'bg-sky-500/20 border-sky-400/35 text-white'
                    : 'bg-transparent border-transparent text-slate-200 hover:bg-slate-200/10'
                }`}
              >
                {item.icon}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{item.label}</span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 shrink-0">
                      {item.group}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>
                </div>
                {isSelected ? (
                  <CornerDownLeft className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </dialog>
  );
}
