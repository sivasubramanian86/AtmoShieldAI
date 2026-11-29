/**
 * @file error-boundary.tsx
 * @description Application-level React Error Boundary for AtmoShieldAI.
 * Traps runtime rendering errors, prevents catastrophic unmounts, provides
 * accessible ARIA alert messaging, and enables single-click session recovery.
 *
 * @module components/common/error-boundary
 * @version 1.2.0
 */

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logger } from '../../utils/logger';

/**
 * State contract for the ErrorBoundary component.
 */
interface ErrorBoundaryState {
  /** Indicates whether an unhandled error occurred in the child component tree. */
  hasError: boolean;
  /** Human-readable error message or diagnostic stack snippet. */
  message: string;
}

/**
 * Props contract for the ErrorBoundary component.
 */
interface ErrorBoundaryProps {
  /** Child component subtree wrapped by this safety boundary. */
  children: React.ReactNode;
}

/**
 * ErrorBoundary React Component Class.
 * Catches JavaScript errors anywhere in its child component tree, logs the exceptions,
 * and displays a resilient fallback user interface with session recovery capabilities.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  /**
   * Derives state from an unhandled error thrown by a child component.
   *
   * @param error - The unhandled Error instance caught by React.
   * @returns Updated state with `hasError: true` and the error message.
   */
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  /**
   * Logs caught exceptions through the centralized structured frontend logger.
   *
   * @param error - The caught runtime exception.
   * @param errorInfo - React component stack trace.
   */
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    logger.error('Uncaught error trapped by ErrorBoundary', error, {
      componentStack: errorInfo.componentStack,
    });
  }

  /**
   * Renders either the error recovery screen (if caught) or normal child components.
   *
   * @returns Rendered React element or error boundary fallback.
   */
  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6"
        >
          <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-slate-900 p-6 shadow-xl space-y-4 text-center">
            <AlertTriangle aria-hidden="true" className="h-10 w-10 text-rose-400 mx-auto" />
            <h1 className="text-lg font-bold">AtmoShieldAI Encountered an Error</h1>
            <p className="text-xs text-slate-400 font-mono">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition"
              aria-label="Recover session from error state"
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
