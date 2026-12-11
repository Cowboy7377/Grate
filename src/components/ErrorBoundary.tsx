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
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#0D1410] p-6 text-[#F2EFE9]">
          <div className="max-w-md rounded-2xl border border-white/15 bg-[#111B15] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-semibold text-[#D49B35]">
              Expedition Interrupted
            </h2>
            <p className="mt-2 text-sm text-[#9BB09F]">
              Something went wrong while syncing data. Your saved progress remains safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#D49B35] px-5 py-2.5 text-xs font-semibold text-[#0D1410] hover:bg-[#e1a842]"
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
