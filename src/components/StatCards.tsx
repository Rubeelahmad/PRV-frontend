'use client';

import { useEffect, useState } from 'react';
import { fetchStats, type ListingStatus, type Stats } from '@/lib/api';
import { useReportError } from './ErrorToast';
import { EMPTY, formatCount } from '@/lib/format';

const CARDS: { status: ListingStatus; label: string; accent: string }[] = [
  { status: 'draft', label: 'Draft', accent: 'bg-slate-400' },
  { status: 'live', label: 'Live', accent: 'bg-emerald-500' },
  { status: 'sold', label: 'Sold', accent: 'bg-indigo-500' },
];

type Props = {
  q: string; // the current search, the only thing stats depend on
  selected: ListingStatus[];
  onSelect: (status: ListingStatus) => void;
};

export function StatCards({ q, selected, onSelect }: Props) {
  const reportError = useReportError();
  // `stats` is null until the first success. A failure leaves it as it was or
  // null: the cards show "—" and never touch the table.
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false; // a slow old answer must not replace a newer one
    setLoading(true);
    fetchStats(q)
      .then((res) => {
        if (stale) return;
        setStats(res);
        setFailed(false);
        setLoading(false);
      })
      .catch((err) => {
        if (stale) return;
        reportError(err, 'listings-stats');
        // Old counts belong to another search: do not show them as if they matched.
        setStats(null);
        setFailed(true);
        setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [q, reportError]);

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      {CARDS.map(({ status, label, accent }) => {
        const active = selected.length === 1 && selected[0] === status;
        return (
          <button
            key={status}
            type="button"
            onClick={() => onSelect(status)}
            aria-pressed={active}
            className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              active ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300'
            } ${loading ? 'opacity-60' : ''}`}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <span aria-hidden className={`h-2 w-2 rounded-full ${accent}`} />
              {label}
            </span>
            <span className="mt-1 block text-3xl font-semibold tabular-nums">
              {failed || !stats ? EMPTY : formatCount(stats[status])}
            </span>
          </button>
        );
      })}
    </div>
  );
}
