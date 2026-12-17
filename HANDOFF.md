# Handoff to the backend team (PRV-2417)

Two things in the listings screen need a backend change. Both are on
`GET /crm/listings`, and both are already sent by the frontend, so nothing needs
to change on our side when they ship.

| # | Request | Parameter | Section |
|---|---|---|---|
| 1 | Sort by agent | `sort=agent` | [below](#1-sort-listings-by-agent) |
| 2 | Filter by beds | `beds=1,3` | [further down](#2-filter-listings-by-beds) |

Reminder of the rules behind these requests: the contract (`openapi.json`) is the only
truth about the API, the frontend never sorts or filters loaded rows, and the API
silently ignores keys it does not know.

## 1. Sort listings by agent

The listings table must sort by **Agent**. `openapi.json` only allows
`price`, `beds`, `listedAt`, `updatedAt` for `sort`, and the API silently ignores
any other key (200, newest `updatedAt` first). The frontend does not sort loaded
rows in the browser, so we need this on the server.

### What we need

| | |
|---|---|
| Endpoint and method | `GET /crm/listings` |
| Parameter we send | `sort=agent` (with `order=asc` or `order=desc`) |
| What the value means | Order by the agent's `displayName` (the name shown on screen), case-insensitive, A to Z when `asc` |
| Default direction | The UI sends `asc` the first time the Agent header is clicked. The endpoint default stays `desc`, as today |
| Where empty values go | Listings with no agent (`agent: null`) go **last in both directions**, same as empty prices |
| Tie-breaker | `id` ascending, so paging never repeats or skips a row |
| Screens that use it | Listings page (`/crm/listings`, PRV-2417) only, for now |

Everything else stays as it is: `q`, `status`, `page`, `pageSize`, `order`, and the
other sort keys. `/crm/listings/stats` is not affected and still only takes `q`.

### What we need you to tell us back

1. Confirm the key name is exactly `agent` (or tell us the name to use instead).
2. Confirm `agent` is added to the `sort` enum in `openapi.json`.
3. Confirm sorting is by `displayName`, case-insensitive, nulls last in both directions, tie-break `id` asc.
4. **Will an unknown `sort` value now answer 400?** Today it is silently ignored, which
   is why we cannot tell whether our request worked. We would prefer a 400.
5. When it is deployed, so we can check it.

### Until it ships

The frontend already sends `sort=agent&order=...`. Until the backend supports it, the
API ignores the key and returns newest `updatedAt` first, so the Agent column arrow
will show but the rows will not be in agent order. That is expected, and the
frontend should not be "fixed" to hide it.

## 2. Filter listings by beds

The listings screen has a Beds filter (1, 2, 3, 4; several can be picked). `openapi.json`
has no beds filter: `q` only matches reference, title and community, and `status` is the
only other filter. The frontend does not filter loaded rows or guess from titles, so we need this on the server.

### What we need

| | |
|---|---|
| Endpoint and method | `GET /crm/listings` |
| Parameter we send | `beds`, for example `beds=2` or `beds=1,3` |
| What the value means | Comma-separated whole numbers. A listing matches when its `beds` equals **any** of them (same style as `status`) |
| Default | Not sent when no beds are picked: no beds filter, all listings |
| Empty values | A listing with no `beds` value never matches a beds filter |
| Combines with | `q`, `status`, `sort`, `order`: all must hold. `meta.total` must count the filtered rows |
| Tie-breaker | Unchanged: the current sort order, then `id` ascending |
| Screens that use it | Listings page (PRV-2417) only, for now |

`/crm/listings/stats` is **not** affected and still takes only `q`. The counter cards do
not change with the beds filter, so we are not asking for `beds` on stats.

### What we need you to tell us back

1. Confirm the parameter name is exactly `beds` and that it is added to `openapi.json`.
2. Confirm the multi-value format (comma-separated, like `status`) and the "any of" meaning.
3. What are the largest and smallest bed counts we should offer? We assume 1 to 4. Is a studio `0`?
4. What does the API do with an invalid value such as `beds=abc`: a 400, or ignore it?
5. When it is deployed, so we can check it.

### Until it ships

The frontend already sends `beds`. Until the backend supports it the API ignores the
parameter, so picking a bed count highlights the button and resets to page 1 but the rows
are not filtered. That is expected, and the frontend should not be changed to hide it.
