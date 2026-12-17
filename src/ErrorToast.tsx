import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Alert, Snackbar } from '@mui/material';

// The one and only error message users ever see.
const GENERIC_MESSAGE = 'An error occurred, please try again later';

type ReportError = (error: unknown, context: string) => void;

const ErrorToastContext = createContext<ReportError>(() => {});

export function useReportError(): ReportError {
  return useContext(ErrorToastContext);
}

export function ErrorToastProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const report = useCallback<ReportError>((error, context) => {
    // The detail goes to the console only, never on screen.
    console.error(`[${context}]`, error);
    setOpen(true);
  }, []);

  const value = useMemo(() => report, [report]);

  return (
    <ErrorToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={open}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') setOpen(false);
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity="error" variant="filled" onClose={() => setOpen(false)}>
          {GENERIC_MESSAGE}
        </Alert>
      </Snackbar>
    </ErrorToastContext.Provider>
  );
}
