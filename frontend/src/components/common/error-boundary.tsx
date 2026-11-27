import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6"
        >
          <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-slate-900 p-6 shadow-xl space-y-4 text-center">
            <AlertTriangle className="h-10 w-10 text-rose-400 mx-auto" />
            <h1 className="text-lg font-bold">AtmoShieldAI Encountered an Error</h1>
            <p className="text-xs text-slate-400 font-mono">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Recover Session</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
