import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface WindowErrorBoundaryProps {
  appTitle: string;
  children: ReactNode;
  onReload?: () => void;
}

interface WindowErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  retryKey: number;
}

export class WindowErrorBoundary extends Component<
  WindowErrorBoundaryProps,
  WindowErrorBoundaryState
> {
  state: WindowErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    retryKey: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<WindowErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดภายในแอปนี้',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[SxnOS WindowErrorBoundary] ${this.props.appTitle}:`, error, info.componentStack);
  }

  private handleReload = () => {
    this.setState((prev) => ({
      hasError: false,
      errorMessage: '',
      retryKey: prev.retryKey + 1,
    }));
    this.props.onReload?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="h-full w-full flex flex-col items-center justify-center p-6 text-center gap-4"
          data-testid="error-boundary-fallback"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-200/40 flex items-center justify-center text-amber-200">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h2 className="text-base font-semibold text-white">
              {this.props.appTitle} พบข้อผิดพลาด
            </h2>
            <p className="text-xs text-slate-200/80 leading-relaxed">
              SxnOS แยกข้อผิดพลาดนี้ไว้เฉพาะหน้าต่าง หน้าต่างอื่นและ Dock ยังทำงานได้ปกติ
            </p>
            {this.state.errorMessage ? (
              <p className="text-xs font-mono text-amber-100 bg-slate-950/55 border border-white/15 rounded-xl px-3 py-2 break-words">
                {this.state.errorMessage}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={this.handleReload}
            data-testid="error-boundary-reload"
            className="sxn-pressable inline-flex items-center gap-2 min-h-[38px] px-4 rounded-full bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/45 text-white text-xs font-semibold"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>โหลดแอปใหม่</span>
          </button>
        </div>
      );
    }

    return (
      <div key={this.state.retryKey} className="h-full w-full">
        {this.props.children}
      </div>
    );
  }
}
