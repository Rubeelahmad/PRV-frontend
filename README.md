# PRV-2417 Listings page

`npm install`, then `npm run dev`. `npm run typecheck` checks types.

Stack: Next.js (App Router), React, TypeScript, Tailwind CSS. The server is `src/lib/mockApi.ts` (untouched).
Open http://localhost:3000 after `npm run dev`.

## Choices where the ticket was unclear

- **Agent sort**: not in the contract. Sent as `sort=agent`; see `HANDOFF.md`.
- **First click on a header** sorts ascending, the second flips to descending. The
  default order (newest `updatedAt` first) has no visible column, so no arrow shows.
- **Sort is remembered** in localStorage under `crm.listings.sort`. Search and status
  filters are not remembered, only sort (as the house rules ask).
- **Clicking a card** filters to that one status (replacing any multi-select). Clicking
  the active card again clears it. Cards count the current search and ignore the status filter.
- **Dates** are shown in the Dubai timezone, day first (en-GB), so every laptop shows the same day.
- **Failures**: one generic toast. A failed table shows "Listings could not be loaded"
  with a retry button, never the empty state. A failed card row shows "—". The table and
  the cards load independently, so one failing does not affect the other.
- **Sort is read from localStorage after mount**, so the server HTML and first client render match.
- **Status filter** is three toggle buttons (multi-select); the cards are a second way to set it.
- **Stale responses** are dropped with a per-effect `stale` flag in the effect cleanup.
