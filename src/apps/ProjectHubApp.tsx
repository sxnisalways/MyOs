import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { SquircleIcon } from '../components/os/AppIcon';
import {
  CATEGORY_LABELS,
  ICON_GRADIENT_PRESETS,
  getHubApps,
  type AppCategory,
  type AppFilterCategory,
} from '../registry/appsRegistry';
import { useOSStore } from '../store/useOSStore';

const FILTERS: readonly AppFilterCategory[] = ['all', 'game', 'world', 'tool'];

export function ProjectHubApp() {
  const { customApps, openApp, addCustomApp, removeCustomApp } = useOSStore();
  const [filter, setFilter] = useState<AppFilterCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<AppCategory>('tool');
  const [gradientId, setGradientId] = useState<string>(ICON_GRADIENT_PRESETS[0].id);
  const [formError, setFormError] = useState<string | null>(null);

  const apps = useMemo(() => {
    const list = getHubApps(customApps);
    if (filter === 'all') return list;
    return list.filter((a) => a.category === filter);
  }, [customApps, filter]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const res = addCustomApp({ title, url, category, gradientId });
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setTitle('');
    setUrl('');
    setCategory('tool');
    setGradientId(ICON_GRADIENT_PRESETS[0].id);
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 flex flex-col gap-4">
      {/* Category Pills + Add Web Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white/10 border border-white/15"
          role="tablist"
          aria-label="หมวดหมู่โปรเจกต์"
        >
          {FILTERS.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`hub-filter-${cat}`}
                onClick={() => setFilter(cat)}
                className={`sxn-pressable px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white/25 text-white border border-white/30'
                    : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/10'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="hub-add-toggle"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="sxn-pressable inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold text-white bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/45 shadow-[0_0_16px_rgba(34,211,238,0.22)]"
        >
          {showAddForm ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ปิด</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>เพิ่มเว็บใหม่</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Add Custom Web App Drawer */}
      {showAddForm ? (
        <form
          onSubmit={handleSubmit}
          data-testid="hub-add-form"
          className="sxn-glass-card rounded-2xl p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-slate-200 font-medium">ชื่อเว็บ</span>
              <input
                type="text"
                required
                value={title}
                data-testid="hub-input-title"
                placeholder="เช่น เว็บไซต์ของฉัน"
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 rounded-xl bg-slate-950/45 border border-white/20 px-3 text-xs text-white placeholder:text-slate-300/45 focus:outline-none focus:border-cyan-300/70"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-slate-200 font-medium">URL</span>
              <input
                type="text"
                required
                value={url}
                data-testid="hub-input-url"
                placeholder="https://example.vercel.app"
                onChange={(e) => setUrl(e.target.value)}
                className="w-full h-9 rounded-xl bg-slate-950/45 border border-white/20 px-3 text-xs text-white placeholder:text-slate-300/45 focus:outline-none focus:border-cyan-300/70"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-200 mr-1">หมวดหมู่:</span>
              {(['game', 'world', 'tool'] as AppCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                    category === cat
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-white/8 border-white/15 text-slate-200'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-200 mr-1">สีไอคอน:</span>
              {ICON_GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-label={preset.label}
                  title={preset.label}
                  onClick={() => setGradientId(preset.id)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    gradientId === preset.id ? 'border-white scale-110' : 'border-white/25'
                  }`}
                  style={{ background: preset.gradient }}
                />
              ))}
            </div>
          </div>

          {formError ? (
            <p className="text-xs text-rose-200 bg-rose-500/20 border border-rose-300/35 rounded-xl px-3 py-1.5">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="hub-add-submit"
              className="sxn-pressable inline-flex items-center gap-1.5 h-8 px-4 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-cyan-400 to-indigo-500 border border-white/30 shadow-md"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>บันทึกเว็บ</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* Clean VisionOS App Grid — ONLY Squircle Icon, Short Title & เปิด Pill */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {apps.map((app) => (
          <div
            key={app.id}
            data-testid={`hub-card-${app.id}`}
            className="sxn-glass-card relative group rounded-[22px] p-4 flex flex-col items-center gap-3 text-center transition-transform duration-150 hover:-translate-y-0.5"
          >
            {app.isCustom ? (
              <button
                type="button"
                aria-label={`ลบ ${app.title}`}
                data-testid={`hub-delete-${app.id}`}
                onClick={() => removeCustomApp(app.id)}
                className="sxn-pressable absolute top-2 right-2 w-7 h-7 rounded-full bg-rose-500/25 hover:bg-rose-500/45 border border-rose-200/35 flex items-center justify-center text-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : null}

            <SquircleIcon
              name={app.iconName}
              gradient={app.accentGradient}
              glowColor={app.glowColor}
              sizeClass="w-14 h-14 rounded-[18px]"
              iconClass="w-7 h-7"
            />

            <span className="text-sm font-semibold text-white leading-tight truncate max-w-full">
              {app.shortTitle}
            </span>

            <button
              type="button"
              data-testid={`hub-open-${app.id}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable w-full max-w-[92px] h-7 rounded-full text-xs font-semibold text-white bg-white/18 hover:bg-white/28 border border-white/28"
            >
              เปิด
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
