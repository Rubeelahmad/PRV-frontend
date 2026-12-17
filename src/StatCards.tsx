import { useEffect, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { fetchStats, type ListingStatus, type Stats } from './api';
import { useReportError } from './ErrorToast';
import { EMPTY, formatCount } from './format';

const CARDS: { status: ListingStatus; label: string }[] = [
  { status: 'draft', label: 'Draft' },
  { status: 'live', label: 'Live' },
  { status: 'sold', label: 'Sold' },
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
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 2, mb: 2 }}>
      {CARDS.map(({ status, label }) => {
        const active = selected.length === 1 && selected[0] === status;
        return (
          <ButtonBase
            key={status}
            onClick={() => onSelect(status)}
            aria-pressed={active}
            sx={{
              display: 'block',
              textAlign: 'left',
              p: 2,
              borderRadius: 1,
              border: 1,
              borderColor: active ? 'primary.main' : 'divider',
              bgcolor: active ? 'action.selected' : 'background.paper',
              opacity: loading ? 0.6 : 1,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h4" component="p">
              {failed || !stats ? EMPTY : formatCount(stats[status])}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
