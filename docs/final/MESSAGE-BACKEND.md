# Public ledger backend draft — not integrated or published

2026-12-05. Work already started before the author reprioritized World composition. Preserve the isolated, tested draft; do not claim the public board is complete. Current reader still disables submission and explicitly contains no simulated visitor messages.

## Existing-service path prepared

Reuse the dependency-free Node server. `ledger.mjs` stores real records in a directory outside `public/` with atomic replacement and process-local serialization. Inputs are length/type checked, submissions require a signed client-bound timed challenge, a honeypot and at most one link; one submission/minute and six/day per keyed client digest. All submissions are pending until explicit moderator approval. The public endpoint exposes only approved id/name/body/date, never client hashes, pending/rejected content or the moderator key. Corrupt input storage fails closed instead of being discarded.

The preview defaults to backend disabled. Explicit local draft exercise: `GRAYBOX_ENABLE_LEDGER=true node scripts/preview-final.mjs`. The frontend is intentionally not yet wired to this draft. No account, cloud resource, extra runtime dependency or recurring service was introduced. Runtime data/key files are ignored; moderation key and data files use mode 0600. `scripts/moderate-final.mjs` supports listing/approving/rejecting with a local key or an environment token; secrets are never embedded in the browser.

## Checks / operational limits

Six isolated tests cover persistence across store reopen, public/pending separation and privacy, serialized replay/rate limits, server validation and moderator authorization, corrupt-data preservation, HTTP origin/moderation behavior, and disabled-mode/legacy static regression. Tests use temporary directories and an ephemeral loopback port; no fixture entry is added to the artwork's actual ledger. UI submission, service restart deployment and public endpoint abuse tests remain to integrate.

This is a **single-process** store, not a cluster/multi-writer database. A hosted version needs persistent disk and backups, a TLS reverse proxy, explicit public origin and careful proxy-header configuration. Only enable trusted forwarding behind a proxy that overwrites the header; the default uses the actual socket address. Volume availability, capacity/retention operations, restoring backups, edge-level request protection and ongoing human review are operating responsibilities. The file store is bounded at 10,000 records; it does not silently delete history.

## Hosting decision remains open

Existing static hosting can keep serving World/Map but cannot persist submissions. Two concrete paths remain: a Node process with durable disk, or the existing static site plus a lightweight hosted function/database. Provider pricing, quotas, region, account permissions, access ownership and maintenance must be checked when this is prioritized. No provider has been selected, account accessed, expense incurred or public origin configured. The author chooses hosting/permissions and approves publication after a reviewable integration. Do not treat local tests as public persistence or release completion.
