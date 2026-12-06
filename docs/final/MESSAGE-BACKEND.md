# Ledger backend — local integration, not publicly hosted

2026-12-05. Iteration 10 connects the World Genealogy reader to the existing API. Available service supports actual reading and pending submissions; unavailable service is clearly disabled. Historical study readers retain their old disclosure. No simulated public messages; local integration does not complete public hosting/release.

## Existing-service path prepared

Reuse the dependency-free Node server. `ledger.mjs` stores real records in a directory outside `public/` with atomic replacement and process-local serialization. Inputs are length/type checked, submissions require a signed client-bound timed challenge, a honeypot and at most one link; one submission/minute and six/day per keyed client digest. All submissions are pending until explicit moderator approval. The public endpoint exposes only approved id/name/body/date, never client hashes, pending/rejected content or the moderator key. Corrupt input storage fails closed instead of being discarded.

The preview defaults to backend disabled. Local integrated review: `GRAYBOX_FINAL_PORT=4352 GRAYBOX_ENABLE_LEDGER=true node scripts/preview-final.mjs`. The existing 4350 process remains running without its backend. No account, cloud resource, extra dependency or recurring service was introduced. Runtime data/key files stay outside public and Git; modes are 0600. `GRAYBOX_FINAL_PORT=4352 node scripts/moderate-final.mjs list` lists pending records; `approve ID` / `reject ID` explicitly moderates them. The CLI reads the ignored local key; no secret is embedded in the browser or printed by startup. Keep the process and disk directory for persistence; restart with the same directory to reopen.

## Checks / operational limits

Existing isolated tests cover disk reopen, public/pending privacy, replay/rate limits, server validation/authority, corruption preservation, HTTP origin/moderation and disabled-mode behavior. Iteration 10 adds an actual browser reader/form test using a separate temporary store/ephemeral origin; no fixture entry is sent to the artwork's real review store. Frontend uses textContent for original messages, aborts pending loads on exit and restores navigation focus. Final results are linked in the current iteration evidence. Public deployment/restart/abuse checks remain outstanding.

This is a **single-process** store, not a cluster/multi-writer database. A hosted version needs persistent disk and backups, a TLS reverse proxy, explicit public origin and careful proxy-header configuration. Only enable trusted forwarding behind a proxy that overwrites the header; the default uses the actual socket address. Volume availability, capacity/retention operations, restoring backups, edge-level request protection and ongoing human review are operating responsibilities. The file store is bounded at 10,000 records; it does not silently delete history.

## Hosting decision remains open

Existing static hosting can keep serving World/Map but cannot persist submissions. Two concrete paths remain: a Node process with durable disk, or the existing static site plus a lightweight hosted function/database. Provider pricing, quotas, region, account permissions, access ownership and maintenance must be checked when this is prioritized. No provider has been selected, account accessed, expense incurred or public origin configured. The author chooses hosting/permissions and approves publication after a reviewable integration. Do not treat local tests as public persistence or release completion.
