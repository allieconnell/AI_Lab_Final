import React from 'react';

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
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while loading the page.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something unexpected happened. Refreshing usually clears it right up.';
      try {
        const parsed = JSON.parse(this.state.message) as { operationType?: string };
        if (parsed?.operationType) {
          friendlyMessage =
            'We could not sync your saved progress right now. Please sign in with a verified email and refresh.';
        }
      } catch {
        // non-JSON error message
      }

      return (
        <div className="min-h-screen bg-[#FBF8F4] text-[#1B1633] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-[#3A2B6D]">
              Let&apos;s get you back on track
            </h1>
            <p className="mt-3 text-base text-[#3E3757] leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-3 rounded-xl bg-[#CE4C6D] text-white text-base font-bold hover:bg-[#B03656] transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
