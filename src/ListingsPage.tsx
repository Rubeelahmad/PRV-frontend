import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from '@mui/material';
import {
  fetchListings,
  PAGE_SIZE,
  type Listing,
  type SortKey,
} from './api';
import { useReportError } from './ErrorToast';
import { EMPTY, formatDate, formatPrice } from './format';
import { loadSort, saveSort, type SortState } from './sortStorage';

type Column = {
  label: string;
  sortKey?: SortKey; // present = the header is clickable
  align?: 'right';
  render: (l: Listing) => string;
};

const COLUMNS: Column[] = [
  { label: 'Reference', render: (l) => l.reference },
  { label: 'Title', render: (l) => l.title },
  { label: 'Community', render: (l) => l.community },
  { label: 'Price', sortKey: 'price', align: 'right', render: (l) => formatPrice(l.price) },
  { label: 'Beds', sortKey: 'beds', align: 'right', render: (l) => String(l.beds) },
  { label: 'Listed on', sortKey: 'listedAt', render: (l) => formatDate(l.listedAt) },
  { label: 'Agent', sortKey: 'agent', render: (l) => l.agent?.displayName ?? EMPTY },
  { label: 'Status', render: (l) => l.status },
];

type TableState =
  | { kind: 'loading'; rows: Listing[]; total: number }
  | { kind: 'ready'; rows: Listing[]; total: number }
  | { kind: 'error'; rows: Listing[]; total: number };

export function ListingsPage() {
  const reportError = useReportError();
  const [sort, setSort] = useState<SortState>(loadSort);
  const [page, setPage] = useState(0);
  const [table, setTable] = useState<TableState>({ kind: 'loading', rows: [], total: 0 });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    // If the inputs change before the answer arrives, this run is stale:
    // its answer is dropped, so a slow old response can never replace a newer one.
    let stale = false;
    setTable((t) => ({ kind: 'loading', rows: t.rows, total: t.total }));
    fetchListings({ page, sort: sort.sort, order: sort.order, q: '', statuses: [] })
      .then((res) => {
        if (stale) return;
        setTable({ kind: 'ready', rows: res.data, total: res.meta.total });
      })
      .catch((err) => {
        if (stale) return;
        reportError(err, 'listings');
        setTable({ kind: 'error', rows: [], total: 0 });
      });
    return () => {
      stale = true;
    };
  }, [page, sort, reloadTick, reportError]);

  function onSort(key: SortKey) {
    const next: SortState =
      sort.sort === key
        ? { sort: key, order: sort.order === 'asc' ? 'desc' : 'asc' }
        : { sort: key, order: 'asc' };
    saveSort(next);
    setSort(next);
    setPage(0); // any change to sort goes back to the first page
  }

  const first = page * PAGE_SIZE + 1;
  const last = Math.min((page + 1) * PAGE_SIZE, table.total);
  const loading = table.kind === 'loading';

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" component="h1" gutterBottom>
        Listings
      </Typography>

      <Paper variant="outlined">
        <TableContainer sx={{ position: 'relative', minHeight: 200 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {COLUMNS.map((c) => (
                  <TableCell
                    key={c.label}
                    align={c.align}
                    sortDirection={c.sortKey && sort.sort === c.sortKey ? sort.order : false}
                    sx={{ fontWeight: 600 }}
                  >
                    {c.sortKey ? (
                      <TableSortLabel
                        active={sort.sort === c.sortKey}
                        direction={sort.sort === c.sortKey ? sort.order : 'asc'}
                        onClick={() => onSort(c.sortKey!)}
                      >
                        {c.label}
                      </TableSortLabel>
                    ) : (
                      c.label
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody sx={{ opacity: loading && table.rows.length ? 0.5 : 1 }}>
              {table.kind === 'error' ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6 }}>
                    <Typography gutterBottom>Listings could not be loaded.</Typography>
                    <Button onClick={() => setReloadTick((n) => n + 1)}>Try again</Button>
                  </TableCell>
                </TableRow>
              ) : table.kind === 'ready' && table.rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6 }}>
                    No listings found.
                  </TableCell>
                </TableRow>
              ) : (
                table.rows.map((l) => (
                  <TableRow key={l.id} hover>
                    {COLUMNS.map((c) => (
                      <TableCell key={c.label} align={c.align}>
                        {c.label === 'Status' ? (
                          <Chip size="small" label={l.status} sx={{ textTransform: 'capitalize' }} />
                        ) : (
                          c.render(l)
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {loading && (
            <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
              <CircularProgress size={32} />
            </Box>
          )}
        </TableContainer>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5 }}>
          <Typography variant="body2" color="text.secondary">
            {table.kind === 'ready' && table.total > 0
              ? `Showing ${first}–${last} of ${table.total}`
              : ' '}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button
              disabled={table.kind !== 'ready' || (page + 1) * PAGE_SIZE >= table.total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}
