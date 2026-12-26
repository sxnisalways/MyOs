import { useEffect, useRef, useState, type FormEvent } from 'react';
import { THEME_IDS, THEMES, isValidThemeId } from '../constants/osConstants';
import { APPS_REGISTRY, DEFAULT_WEB_APPS, getHubApps } from '../registry/appsRegistry';
import { useOSStore } from '../store/useOSStore';

interface LogEntry {
  id: number;
  kind: 'cmd' | 'out' | 'err';
  text: string;
}

const WELCOME_LINES: LogEntry[] = [
  { id: 1, kind: 'out', text: 'SxnOS v2.0 — เทอร์มินัลเชิงพื้นที่พร้อมใช้งาน' },
  {
    id: 2,
    kind: 'out',
    text: 'พิมพ์ help เพื่อดูคำสั่งทั้งหมด (เช่น open focus, open sketch, open arcade, neofetch)',
  },
];

export function TerminalApp() {
  const {
    theme,
    setTheme,
    ecoMode,
    toggleEcoMode,
    uiSfxEnabled,
    toggleUiSfx,
    openApp,
    customApps,
    notes,
    focusData,
    customWallpaper,
    viewport,
    visibleWindowCount,
  } = useOSStore();

  const [history, setHistory] = useState<LogEntry[]>(WELCOME_LINES);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(10);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [history]);

  const append = (entries: Array<{ kind: 'cmd' | 'out' | 'err'; text: string }>) => {
    setHistory((prev) => [
      ...prev,
      ...entries.map((entry) => {
        const id = nextIdRef.current;
        nextIdRef.current += 1;
        return { id, ...entry };
      }),
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = args.join(' ').trim();

    if (cmd === 'clear') {
      setHistory([]);
      return;
    }

    const out: Array<{ kind: 'cmd' | 'out' | 'err'; text: string }> = [
      { kind: 'cmd', text: `sxn@os ~ % ${trimmed}` },
    ];

    switch (cmd) {
      case 'help':
        out.push({
          kind: 'out',
          text: [
            'คำสั่งที่รองรับ:',
            '  help                 แสดงคำสั่งทั้งหมด',
            '  projects             แสดงรายชื่อแอปและโปรเจกต์ทั้งหมด',
            '  open <id>            เปิดแอป (เช่น open focus, open sketch, open arcade, open notes)',
            '  theme <id>           เปลี่ยนธีม (midnight-aurora | cyber-neon | deep-ocean)',
            '  eco                  สลับโหมดประหยัดพลังงาน',
            '  sfx                  เปิด/ปิด เสียง UI',
            '  neofetch             แสดงข้อมูลสรุป SxnOS v2.0',
            '  date                 แสดงวันและเวลาปัจจุบัน',
            '  clear                ล้างหน้าจอเทอร์มินัล',
          ].join('\n'),
        });
        break;

      case 'projects': {
        const all = getHubApps(customApps);
        const lines = all.map((a) => `  • ${a.id.padEnd(14, ' ')} ${a.title}${a.url ? ` (${a.url})` : ''}`);
        out.push({
          kind: 'out',
          text: `โปรเจกต์และแอปใน SxnOS (${all.length}):\n${lines.join('\n')}`,
        });
        break;
      }

      case 'open': {
        if (!arg) {
          out.push({
            kind: 'err',
            text: 'ระบุชื่อแอปด้วย เช่น: open focus, open sketch หรือ open arcade',
          });
          break;
        }
        const target = arg.toLowerCase();
        const catalog = [...APPS_REGISTRY, ...DEFAULT_WEB_APPS, ...customApps];
        const found = catalog.find(
          (a) =>
            a.id.toLowerCase() === target ||
            a.shortTitle.toLowerCase() === target ||
            a.title.toLowerCase() === target
        );
        if (!found) {
          out.push({
            kind: 'err',
            text: `ไม่พบแอป "${arg}" — ลองพิมพ์ projects เพื่อดูรหัสแอปที่ใช้งานได้`,
          });
          break;
        }
        openApp(found.id);
        out.push({ kind: 'out', text: `เปิด ${found.title} (${found.id}) เรียบร้อยแล้ว` });
        break;
      }

      case 'theme': {
        if (!arg) {
          out.push({
            kind: 'out',
            text: `ธีมปัจจุบัน: ${theme} (${THEMES[theme].name})\nตัวเลือก: ${THEME_IDS.join(' | ')}`,
          });
          break;
        }
        if (!isValidThemeId(arg)) {
          out.push({
            kind: 'err',
            text: `ไม่พบธีม "${arg}" — ใช้ได้: ${THEME_IDS.join(' | ')}`,
          });
          break;
        }
        setTheme(arg);
        out.push({ kind: 'out', text: `เปลี่ยนธีมเป็น ${THEMES[arg].name} (${arg}) แล้ว` });
        break;
      }

      case 'eco': {
        const nextEco = !ecoMode;
        toggleEcoMode();
        out.push({
          kind: 'out',
          text: `โหมดประหยัดพลังงาน: ${nextEco ? 'เปิดแล้ว (Blur 0px)' : 'ปิดแล้ว (Glass 12px)'}`,
        });
        break;
      }

      case 'sfx': {
        const nextSfx = !uiSfxEnabled;
        toggleUiSfx();
        out.push({
          kind: 'out',
          text: `เสียง UI: ${nextSfx ? 'เปิดแล้ว' : 'ปิดแล้ว'}`,
        });
        break;
      }

      case 'neofetch':
        out.push({
          kind: 'out',
          text: [
            '   ✦ SxnOS v2.0 (Luminous Glass + Lazy Chunks)',
            `   ธีม:        ${THEMES[theme].name} (${theme})`,
            `   พื้นหลัง:    ${customWallpaper ? 'ภาพกำหนดเอง (พักออโรร่า)' : 'ออโรร่าสด'}`,
            `   โหมดประหยัด: ${ecoMode ? 'ON' : 'OFF'}`,
            `   เสียง UI:    ${uiSfxEnabled ? 'ON' : 'OFF'}`,
            `   หน้าจอ:      ${viewport.width} × ${viewport.height}`,
            `   หน้าต่าง:     ${visibleWindowCount} เปิดอยู่`,
            `   งานโฟกัส:    ${focusData.todos.length} รายการ (${focusData.completedSessions} รอบ)`,
            `   โน้ต:        ${notes.length} รายการ`,
            `   เว็บที่เพิ่ม:   ${customApps.length} รายการ`,
          ].join('\n'),
        });
        break;

      case 'date':
        out.push({
          kind: 'out',
          text: new Date().toLocaleString('th-TH', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        });
        break;

      default:
        out.push({
          kind: 'err',
          text: `ไม่รู้จักคำสั่ง "${cmd}" — พิมพ์ help เพื่อดูรายการคำสั่ง`,
        });
    }

    append(out);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    runCommand(input);
    setInput('');
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#06111e]/85 text-emerald-200 font-mono text-xs sm:text-[13px] overflow-hidden">
      <div className="sxn-scroll flex-1 p-4 space-y-2.5 select-text" data-testid="terminal-output">
        {history.map((item) => (
          <pre
            key={item.id}
            className={`whitespace-pre-wrap break-words leading-relaxed font-mono ${
              item.kind === 'cmd'
                ? 'text-cyan-200 font-semibold'
                : item.kind === 'err'
                  ? 'text-rose-300'
                  : 'text-emerald-200/95'
            }`}
          >
            {item.text}
          </pre>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 flex items-center gap-2 px-4 py-3 border-t border-emerald-200/15 bg-slate-950/55"
      >
        <span className="text-cyan-300 shrink-0 select-none">sxn@os ~ %</span>
        <input
          type="text"
          value={input}
          data-testid="terminal-input"
          autoComplete="off"
          spellCheck={false}
          aria-label="ช่องพิมพ์คำสั่งเทอร์มินัล"
          placeholder="help, projects, open notes, neofetch..."
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 min-w-0 bg-transparent text-emerald-100 placeholder:text-emerald-200/35 focus:outline-none font-mono"
        />
      </form>
    </div>
  );
}
