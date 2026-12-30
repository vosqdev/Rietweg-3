import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Er is een onverwachte fout opgetreden.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Applicatiefout opgevangen door ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F2EA] text-[#1E2B22] flex items-center justify-center p-6 font-body">
          <div className="max-w-md w-full bg-white border border-[#DDD7C8] rounded-[8px] p-8 shadow-sm text-center space-y-4">
            <h1 className="text-xl font-heading font-extrabold text-[#1E2B22]">
              De pagina kon even niet worden geladen
            </h1>
            <p className="text-sm text-[#4E5A51] leading-relaxed">
              Vernieuw de pagina om het opnieuw te proberen.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors cursor-pointer"
              >
                Pagina vernieuwen
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    Object.keys(localStorage)
                      .filter((k) => k.startsWith('drn_'))
                      .forEach((k) => localStorage.removeItem(k));
                  } catch {
                    // ignore storage restrictions
                  }
                  window.location.reload();
                }}
                className="px-4 py-2.5 rounded-[3px] border border-[#DDD7C8] bg-[#F5F2EA] hover:bg-[#EFECE3] text-[#1E2B22] text-xs font-heading font-bold transition-colors cursor-pointer"
              >
                Lokale cache herstellen
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
