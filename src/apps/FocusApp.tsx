import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Headphones,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useOSStore } from '../store/useOSStore';
import { audioEngine, useAudioEngine } from '../utils/audioEngine';
import { playFocusComplete, playTap, playToggle } from '../utils/uiSoundFx';

type PresetId = 'focus' | 'short-break' | 'long-break';

interface FocusPreset {
  id: PresetId;
  label: string;
  subtitle: string;
  seconds: number;
  strokeStart: string;
  strokeEnd: string;
}

const FOCUS_PRESETS: readonly FocusPreset[] = [
  {
    id: 'focus',
    label: 'โฟกัส 25 น.',
    subtitle: 'โหมดตั้งใจทำงาน',
    seconds: 25 * 60,
    strokeStart: '#fbbf24',
    strokeEnd: '#f43f5e',
  },
  {
    id: 'short-break',
    label: 'พักสั้น 5 น.',
    subtitle: 'พักสายตาและยืดเส้น',
    seconds: 5 * 60,
    strokeStart: '#22d3ee',
    strokeEnd: '#34d399',
  },
  {
    id: 'long-break',
    label: 'พักยาว 15 น.',
    subtitle: 'รีชาร์จพลังเต็มที่',
    seconds: 15 * 60,
    strokeStart: '#a855f7',
    strokeEnd: '#38bdf8',
  },
] as const;

const RING_RADIUS = 72;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function FocusApp() {
  const {
    focusData,
    addFocusTodo,
    toggleFocusTodo,
    deleteFocusTodo,
    clearCompletedFocusTodos,
    incrementFocusSessions,
  } = useOSStore();
  const audio = useAudioEngine();

  const [presetId, setPresetId] = useState<PresetId>('focus');
  const [remainingSec, setRemainingSec] = useState<number>(FOCUS_PRESETS[0].seconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedBanner, setCompletedBanner] = useState<boolean>(false);
  const [todoText, setTodoText] = useState<string>('');

  const endAtRef = useRef<number | null>(null);
  const activePreset = FOCUS_PRESETS.find((p) => p.id === presetId) ?? FOCUS_PRESETS[0];

  useEffect(() => {
    if (!isRunning) {
      endAtRef.current = null;
      return;
    }

    if (endAtRef.current === null) {
      endAtRef.current = Date.now() + remainingSec * 1000;
    }

    const timerId = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const diffSec = (endAtRef.current - Date.now()) / 1000;
      if (diffSec <= 0) {
        endAtRef.current = null;
        setRemainingSec(0);
        setIsRunning(false);
        setCompletedBanner(true);
        playFocusComplete();
        if (presetId === 'focus') {
          incrementFocusSessions();
        }
      } else {
        setRemainingSec(Math.ceil(diffSec));
      }
    }, 250);

    return () => window.clearInterval(timerId);
  }, [isRunning, presetId, incrementFocusSessions]);

  const handleSelectPreset = (next: FocusPreset) => {
    playTap();
    endAtRef.current = null;
    setIsRunning(false);
    setCompletedBanner(false);
    setPresetId(next.id);
    setRemainingSec(next.seconds);
  };

  const handleStartPause = () => {
    playToggle();
    setCompletedBanner(false);
    if (isRunning) {
      if (endAtRef.current !== null) {
        setRemainingSec(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
      }
      endAtRef.current = null;
      setIsRunning(false);
      return;
    }

    const baseSec = remainingSec <= 0 ? activePreset.seconds : remainingSec;
    setRemainingSec(baseSec);
    endAtRef.current = Date.now() + baseSec * 1000;
    setIsRunning(true);
  };

  const handleReset = () => {
    playTap();
    endAtRef.current = null;
    setIsRunning(false);
    setCompletedBanner(false);
    setRemainingSec(activePreset.seconds);
  };

  const handleAddTodo = (event: FormEvent) => {
    event.preventDefault();
    if (!todoText.trim()) return;
    addFocusTodo(todoText);
    setTodoText('');
  };

  const progress = Math.min(
    1,
    Math.max(0, 1 - remainingSec / Math.max(1, activePreset.seconds))
  );
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const doneCount = focusData.todos.filter((t) => t.done).length;
  const totalCount = focusData.todos.length;

  return (
    <div className="sxn-scroll h-full w-full p-4 grid grid-cols-1 sm:grid-cols-[260px_minmax(0,1fr)] gap-4 min-h-0">
      {/* Left/Top: Pomodoro Timer Panel */}
      <section
        aria-label="ตัวจับเวลาโฟกัส"
        className="sxn-glass-card rounded-[22px] p-4 flex flex-col items-center justify-between gap-3 min-w-0"
      >
        {/* Presets */}
        <div
          className="flex flex-wrap items-center justify-center gap-1.5 w-full"
          role="tablist"
          aria-label="เลือกเวลาโฟกัส"
        >
          {FOCUS_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`focus-preset-${preset.id}`}
                onClick={() => handleSelectPreset(preset)}
                className={`sxn-pressable px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  active
                    ? 'bg-white/24 border-white/40 text-white shadow-sm'
                    : 'bg-white/6 border-white/14 text-slate-200/80 hover:bg-white/14'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Circular SVG Progress Ring */}
        <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`focusRing-${presetId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={activePreset.strokeStart} />
                <stop offset="100%" stopColor={activePreset.strokeEnd} />
              </linearGradient>
            </defs>
            <circle
              cx="90"
              cy="90"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="10"
            />
            <circle
              cx="90"
              cy="90"
              r={RING_RADIUS}
              fill="none"
              stroke={`url(#focusRing-${presetId})`}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
              strokeDashoffset={dashOffset.toFixed(2)}
              style={{ transition: 'stroke-dashoffset 220ms linear' }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span
              data-testid="focus-timer-display"
              className="text-3xl font-semibold tracking-tight text-white tabular-nums drop-shadow-[0_2px_12px_rgba(251,146,60,0.28)]"
            >
              {formatClock(remainingSec)}
            </span>
            <span className="text-[11px] text-slate-200/80 mt-0.5">{activePreset.subtitle}</span>
            <span
              data-testid="focus-sessions-count"
              className="mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-400/20 border border-amber-200/30 text-amber-100 tabular-nums"
            >
              เสร็จแล้ว {focusData.completedSessions} รอบ
            </span>
          </div>
        </div>

        {completedBanner ? (
          <p
            role="status"
            className="w-full text-center text-[11px] font-semibold text-emerald-100 bg-emerald-500/25 border border-emerald-200/35 rounded-xl px-2.5 py-1.5"
          >
            ครบเวลาแล้ว! เก่งมาก พักหายใจสักครู่
          </p>
        ) : null}

        {/* Primary Timer Controls */}
        <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            data-testid="focus-start-pause"
            onClick={handleStartPause}
            className="sxn-pressable flex-1 min-h-[44px] rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white border border-white/30 shadow-[0_8px_22px_rgba(249,115,22,0.28)]"
            style={{
              background: isRunning
                ? 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)'
                : 'linear-gradient(135deg, #f59e0b 0%, #f97316 48%, #e11d48 100%)',
            }}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>พักชั่วคราว</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                <span>เริ่มโฟกัส</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="focus-reset"
            aria-label="รีเซ็ตเวลา"
            onClick={handleReset}
            className="sxn-pressable min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/22 text-white shrink-0"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Integrated Spatial Music 1-tap toggle */}
        <button
          type="button"
          data-testid="focus-music-toggle"
          aria-pressed={audio.isPlaying}
          onClick={() => audioEngine.togglePlay()}
          className={`sxn-pressable w-full min-h-[40px] px-3 rounded-2xl border flex items-center justify-between gap-2 text-left ${
            audio.isPlaying
              ? 'bg-cyan-400/20 border-cyan-200/45 text-cyan-50'
              : 'bg-white/8 border-white/16 text-slate-100 hover:bg-white/14'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Headphones className="w-4 h-4 shrink-0 text-cyan-200" aria-hidden="true" />
            <span className="text-[11px] font-medium truncate">
              {audio.isPlaying ? `กำลังเล่น · ${audio.track.title}` : 'เปิดเพลงสเปเชียล'}
            </span>
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/14 shrink-0">
            {audio.isPlaying ? 'พัก' : 'เล่น'}
          </span>
        </button>
      </section>

      {/* Right/Bottom: Daily To-Do Panel */}
      <section
        aria-label="รายการงานวันนี้"
        className="sxn-glass-card rounded-[22px] p-4 flex flex-col gap-3 min-w-0 min-h-[260px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-white">รายการงานวันนี้</h2>
            <span
              data-testid="focus-todo-summary"
              className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/12 text-cyan-100 tabular-nums shrink-0"
            >
              เสร็จ {doneCount}/{totalCount}
            </span>
          </div>

          {doneCount > 0 ? (
            <button
              type="button"
              data-testid="focus-todo-clear-done"
              onClick={clearCompletedFocusTodos}
              className="sxn-pressable px-2.5 h-7 rounded-full text-[11px] font-medium bg-white/10 hover:bg-rose-500/25 border border-white/18 text-slate-100"
            >
              ล้างที่เสร็จแล้ว
            </button>
          ) : null}
        </div>

        <form onSubmit={handleAddTodo} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={todoText}
            data-testid="focus-todo-input"
            maxLength={200}
            aria-label="เพิ่มงานใหม่"
            placeholder="เพิ่มงานที่ต้องทำวันนี้..."
            onChange={(e) => setTodoText(e.target.value)}
            className="flex-1 min-w-0 h-10 rounded-xl bg-slate-950/45 border border-white/20 px-3 text-xs text-white placeholder:text-slate-300/45 focus:outline-none focus:border-amber-300/70"
          />
          <button
            type="submit"
            data-testid="focus-todo-add"
            className="sxn-pressable h-10 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-amber-500/80 to-rose-500/80 border border-white/25 shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>เพิ่ม</span>
          </button>
        </form>

        <div className="sxn-scroll flex-1 min-h-[140px] space-y-2 pr-0.5" data-testid="focus-todo-list">
          {focusData.todos.length === 0 ? (
            <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center p-4 text-xs text-slate-300/70 gap-1">
              <p className="font-medium text-slate-200/85">ยังไม่มีรายการงาน</p>
              <p>พิมพ์สิ่งที่อยากทำให้เสร็จวันนี้ แล้วเริ่มจับเวลาโฟกัสได้เลย</p>
            </div>
          ) : (
            focusData.todos.map((item) => (
              <div
                key={item.id}
                data-testid={`focus-todo-item-${item.id}`}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl border transition-colors ${
                  item.done
                    ? 'bg-slate-950/40 border-emerald-300/35'
                    : 'bg-slate-950/30 border-white/15 hover:bg-slate-950/40'
                }`}
              >
                <button
                  type="button"
                  data-testid={`focus-todo-toggle-${item.id}`}
                  aria-pressed={item.done}
                  aria-label={item.done ? `ยกเลิกเสร็จสิ้น ${item.text}` : `ทำเครื่องหมายเสร็จ ${item.text}`}
                  onClick={() => toggleFocusTodo(item.id)}
                  className={`sxn-pressable w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                    item.done
                      ? 'bg-emerald-400/90 border-emerald-200 text-slate-950'
                      : 'bg-slate-950/45 border-white/35 text-transparent hover:border-cyan-200/70'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <span
                  className={`flex-1 min-w-0 text-xs break-words ${
                    item.done ? 'line-through text-slate-200/80' : 'text-white'
                  }`}
                >
                  {item.text}
                </span>

                <button
                  type="button"
                  data-testid={`focus-todo-delete-${item.id}`}
                  aria-label={`ลบรายการ ${item.text}`}
                  onClick={() => deleteFocusTodo(item.id)}
                  className="sxn-pressable w-8 h-8 rounded-full flex items-center justify-center text-slate-300/75 hover:text-rose-200 hover:bg-rose-500/25 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default FocusApp;
