import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-[#FAF9F6] dark:bg-[#161513] text-[#1F1E1C] dark:text-[#ECE8E0]">
          <div className="max-w-md w-full rounded-2xl border border-[#E6E2DA] dark:border-[#2E2C27] bg-white dark:bg-[#24221F] p-6 space-y-4">
            <h1 className="font-serif text-xl font-semibold">
              Terjadi kesalahan saat memuat Lembar
            </h1>
            <p className="text-xs font-mono break-words text-[#6B6760] dark:text-[#9C968C]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#2A5448] dark:bg-[#5FA08B] text-white dark:text-[#161513] cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
