import { PauseCircle, Play } from 'lucide-react';
import { MAX_LIVE_IFRAMES } from '../../constants/osConstants';
import type { AppDefinition } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { SquircleIcon } from './AppIcon';

interface IframeAppHostProps {
  app: AppDefinition;
  windowId: string;
}

export function IframeAppHost({ app, windowId }: IframeAppHostProps) {
  const { activeIframeWindowId, resumeIframeWindow, isInteracting } = useOSStore();
  const isLive = activeIframeWindowId === windowId;

  if (!app.url) {
    return (
      <div className="h-full w-full flex items-center justify-center p-6 text-sm text-slate-200">
        ยังไม่ได้ตั้งค่า URL สำหรับ {app.title}
      </div>
    );
  }

  if (!isLive) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-6 text-center gap-4 bg-slate-950/45"
        data-testid={`iframe-paused-${app.id}`}
      >
        <SquircleIcon
          name={app.iconName}
          gradient={app.accentGradient}
          glowColor={app.glowColor}
          sizeClass="w-16 h-16 rounded-[20px]"
          iconClass="w-8 h-8"
        />
        <div className="space-y-1.5 max-w-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-200">
            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
            พักหน้าเว็บเพื่อประหยัดหน่วยความจำ
          </div>
          <h2 className="text-base font-semibold text-white">{app.title}</h2>
          <p className="text-xs text-slate-200/75 leading-relaxed">
            เปิดเว็บแอปสดได้สูงสุด {MAX_LIVE_IFRAMES} หน้าต่างพร้อมกันเพื่อความลื่นไหลบน iPad
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => resumeIframeWindow(windowId)}
            data-testid={`iframe-resume-${app.id}`}
            className="sxn-pressable inline-flex items-center gap-2 min-h-[38px] px-4 rounded-full bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/45 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>แตะเพื่อเปิดต่อ</span>
          </button>
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="sxn-pressable inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-white/14 hover:bg-white/24 border border-white/24 text-white text-xs font-semibold"
          >
            เปิดเต็มแท็บ ↗
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <iframe
        title={app.title}
        src={app.url}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
        allow="autoplay; fullscreen"
        className={`w-full h-full border-0 ${isInteracting ? 'pointer-events-none' : 'pointer-events-auto'}`}
      />
      {isInteracting ? (
        <div
          className="absolute inset-0 bg-transparent pointer-events-auto"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
