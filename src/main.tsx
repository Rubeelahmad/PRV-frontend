import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CssBaseline } from '@mui/material';
import { ErrorToastProvider } from './ErrorToast';
import { ListingsPage } from './ListingsPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CssBaseline />
    <ErrorToastProvider>
      <ListingsPage />
    </ErrorToastProvider>
  </StrictMode>,
);
