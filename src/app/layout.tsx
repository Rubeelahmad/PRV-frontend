import type { Metadata } from 'next';
import { ErrorToastProvider } from '@/components/ErrorToast';
import './globals.css';

export const metadata: Metadata = { title: 'Listings · Provident CRM' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <ErrorToastProvider>{children}</ErrorToastProvider>
      </body>
    </html>
  );
}
