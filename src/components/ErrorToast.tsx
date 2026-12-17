'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

// The one and only error message users ever see.
const GENERIC_MESSAGE = 'An error occurred, please try again later';

type ReportError = (error: unknown, context: string) => void;

const ErrorToastContext = createContext<ReportError>(() => {});

export function useReportError(): ReportError {
  return useContext(ErrorToastContext);
}

export function ErrorToastProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Bumped on every error so the 5 s hide timer restarts for a new error.
  const [count, setCount] = useState(0);

  const report = useCallback<ReportError>((error, context) => {
    // The detail goes to the console only, never on screen.
    console.error(`[${context}]`, error);
    setOpen(true);
    setCount((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), 5000);
    return () => clearTimeout(timer);
  }, [open, count]);

  return (
    <ErrorToastContext.Provider value={report}>
      {children}
      {open && (
        <div
          role="alert"
          className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <span>{GENERIC_MESSAGE}</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="rounded px-1 text-lg leading-none hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            ×
          </button>
        </div>
      )}
    </ErrorToastContext.Provider>
  );
}
