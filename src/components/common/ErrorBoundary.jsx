/**
 * =============================================================================
 * ⚠️ ERROR BOUNDARY — Production-Grade React Error Boundary
 * =============================================================================
 * - Catches any React rendering exception (class component required)
 * - Dev mode: shows full error + stack trace
 * - Prod mode: shows friendly message only (no sensitive details)
 * - "Copy Error" button for easy support ticket creation
 * - Reports error to structured console log
 * =============================================================================
 */

import React from 'react';

const IS_DEV = import.meta.env.VITE_APP_ENV !== 'production' || import.meta.env.DEV;

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, copied: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    // Structured console report — always logs even in production for server-side capture
    console.error(
      '[SFT ErrorBoundary] Uncaught UI Exception:',
      '\n→ Error:', error.message,
      '\n→ Stack:', error.stack,
      '\n→ Component:', errorInfo.componentStack
    );
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, copied: false });
    window.location.reload();
  };

  handleCopyError = () => {
    const { error, errorInfo } = this.state;
    const text = [
      `Error: ${error?.message}`,
      `Stack: ${error?.stack}`,
      `Component: ${errorInfo?.componentStack}`,
    ].join('\n\n');
    navigator.clipboard.writeText(text).then(() => {
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2500);
    });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const { error, errorInfo, copied } = this.state;

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white p-6">
        <div className="bg-gray-900 border border-red-500/20 rounded-2xl p-8 max-w-lg w-full shadow-2xl space-y-5">

          {/* Icon */}
          <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto text-3xl">
            ⚠️
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-center text-gray-100">Something went wrong</h2>
          <p className="text-sm text-gray-400 text-center">
            An unexpected error occurred. Please refresh or contact support if this persists.
          </p>

          {/* Dev: Show error details */}
          {IS_DEV && error && (
            <div className="space-y-2">
              <pre className="text-xs bg-gray-950 p-3 rounded-lg overflow-x-auto text-red-300 border border-gray-800 whitespace-pre-wrap break-words">
                {error.toString()}
              </pre>
              {errorInfo?.componentStack && (
                <pre className="text-xs bg-gray-950 p-3 rounded-lg overflow-x-auto text-gray-500 border border-gray-800 max-h-32 whitespace-pre-wrap break-words">
                  {errorInfo.componentStack}
                </pre>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              onClick={this.handleReload}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg"
            >
              🔄 Reload Application
            </button>
            {IS_DEV && (
              <button
                onClick={this.handleCopyError}
                className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium rounded-xl transition-all border border-gray-700 text-sm"
              >
                {copied ? '✅ Copied!' : '📋 Copy Error Details'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
