import { useState, type FormEvent } from 'react';
import { MAX_CONCURRENT_WINDOWS, MAX_LIVE_IFRAMES } from '../constants/osConstants';
import { useOSStore } from '../store/useOSStore';

interface LogEntry {
  id: number;
  kind: 'input' | 'output';
  text: string;
}

export function TerminalApp() {
  const { theme, ecoMode, visibleWindowCount, viewport, isMobile } = useOSStore();
  const [command, setCommand] = useState('');
  const [entries, setEntries] = useState<LogEntry[]>([
    { id: 1, kind: 'output', text: 'SxnOS Shell v1.0 (TASK-002 command plugins ready)' },
    { id: 2, kind: 'output', text: 'Type "help" for available read-only diagnostics.' },
  ]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = command.trim();
    if (!trimmed) return;

    const lower = trimmed.toLowerCase();
    const nextId = Date.now();

    if (lower === 'clear') {
      setEntries([]);
      setCommand('');
      return;
    }

    let response = `Unknown command "${trimmed}". Try: help, status, theme, uname, clear`;
    if (lower === 'help') {
      response = 'Commands: help | status | theme | uname | clear';
    } else if (lower === 'status') {
      response = `viewport=${viewport.width}x${viewport.height} (${isMobile ? 'mobile' : 'desktop'}) windows=${visibleWindowCount}/${MAX_CONCURRENT_WINDOWS} maxIframe=${MAX_LIVE_IFRAMES} ecoMode=${ecoMode}`;
    } else if (lower === 'theme') {
      response = `activeTheme=${theme}`;
    } else if (lower === 'uname') {
      response = 'SxnOS 1.0.0 Spatial-PWA (3GB-RAM-Safe Profile)';
    }

    setEntries((prev) => [
      ...prev,
      { id: nextId, kind: 'input', text: `sxn@spatial:~$ ${trimmed}` },
      { id: nextId + 1, kind: 'output', text: response },
    ]);
    setCommand('');
  };

  return (
    <div className="h-full w-full flex flex-col bg-slate-950/85 font-mono text-xs text-slate-200">
      <div className="sxn-scroll flex-1 p-3.5 space-y-1.5">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={entry.kind === 'input' ? 'text-sky-300' : 'text-emerald-200/90 break-words'}
          >
            {entry.text}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 border-t border-sky-100/12 bg-slate-900/75"
      >
        <span className="text-sky-400 shrink-0" aria-hidden="true">
          $
        </span>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          data-testid="terminal-input"
          aria-label="SxnOS terminal command"
          placeholder="help"
          className="flex-1 min-w-0 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
      </form>
    </div>
  );
}
