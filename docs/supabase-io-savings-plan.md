# Supabase I/O Savings Plan

Quantified proposals for reducing ToDoozy's Supabase sync and API traffic, based on the
measurements behind the v1.11.2 Usage analytics screen. Every estimate below is
conditional: it assumes adoption of the proposed change and must be re-measured after
rollout before being treated as a realized saving.

Request counts (HTTP/REST calls) and physical disk I/O are different measurements and
are kept separate throughout this document. Fewer requests does not automatically mean
proportionally less physical disk activity on the host.

## Measured baseline

All figures come from one matched window: the hour ending 2026-12-11 13:30
(Europe/Brussels).

### Host disk and swap (physical I/O)

Source: the per-minute host I/O collector (see
[Host I/O collector setup](security-optimization-2026-10-30.md#host-io-collector-setup)).

- 99.68% of sampled disk operations occurred on the system volume rather than the
  database volume, across 59 sampled minutes.
- Swap activity correlated with disk operations at r = 0.989 across 53 matched samples,
  so the measured disk pressure in this window tracks swap on the system volume rather
  than database reads and writes.

### Application requests (HTTP, same hour)

Source: Supabase gateway and function logs. The app's source-labeled request journal
(new in v1.11.2) was not part of this historical baseline — 1.11.1 did not have it.

- ToDoozy 1.11.1 on this Mac issued 108 REST requests.
- The automation issued 23 API calls: 4 `list_tasks`, 17 updates, and 0 `get_task`.

### Matched-window validation

Requests, swap, and system-versus-database disk operations were validated against each
other on the same clock window: the collector's per-minute host samples were aligned
with request counts from the Supabase gateway and function logs for the same hour. This
alignment is what supports attributing the measured disk activity to the system volume
and swap rather than to database I/O driven by the app's requests.

Post-rollout validation uses the same three measures on a fresh matched window:
request counts (now cross-checkable against the app's source-labeled request journal in
addition to the gateway and function logs), swap activity, and system-versus-database
disk operations from the collector.

## Proposals (conditional request-count estimates)

Each proposal reduces request counts. The resulting change in physical disk I/O is a
separate question and still needs measurement after adoption.

1. **Skip the timestamp probe on affected task paths** — Skipping one timestamp probe
   per affected task path saves up to 14 fewer reads in an illustrative 14-project full
   sweep.
2. **Project revision comparison** — One revision check covering all accessible
   projects replaces 56+ quiet task/status requests with 1.
3. **Compact API delta feed** — A compact delta feed reduces a quiet 15-minute
   automation poll from roughly 5 backend requests to 2, or roughly 480 to 192 requests
   per day.
4. **Batched task updates** — One 20-task field-and-label batch replaces 60 HTTP calls
   with 1, in the example of one field change and two label operations per task.

## Status

API 1.3.0 already serves `project_changes` and `batch_update_tasks` (see
Settings → Integrations → API Docs). Adoption by clients and automations, and the
resulting physical disk I/O savings, still need measurement.
