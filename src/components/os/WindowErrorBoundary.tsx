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
      errorMessage: error.message || 'Unexpected rendering error inside this app.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep error scoped and visible in console for debugging without crashing the OS shell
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
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h2 className="text-base font-semibold text-slate-100">
              {this.props.appTitle} hit an error
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              SxnOS isolated this crash so your other windows and Dock stay safe.
            </p>
            {this.state.errorMessage ? (
              <p className="text-xs font-mono text-amber-200/90 bg-slate-950/60 border border-slate-700/70 rounded-lg px-3 py-2 break-words">
                {this.state.errorMessage}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={this.handleReload}
            data-testid="error-boundary-reload"
            className="sxn-pressable inline-flex items-center gap-2 min-h-[38px] px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reload App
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
