# Assignment 3 — verification results

## December 27, 2026 — local Windows test run (AI-assisted)

- PostgreSQL 18.7, isolated local x64 Windows instance (embedded-postgres test tool).
- Schema and seed applied successfully to a disposable database.
- Node automated tests: 14 passed, 0 failed. Coverage includes CRUD, validation, SQL constraints, transaction rollback/concurrency, reporting, HTML/calculator routes, and mocked upstream errors.
- Local homepage: HTTP 200; confirmed full name and student ID in footer.
- Newman (Postman collection CLI): 22 requests, 45 assertions, 0 failed. Positive and negative tests completed against real PostgreSQL.
- Live Nominatim and Open-Meteo combined location lookup: HTTP 200 (824 ms). Repeat lookup: HTTP 200 (2 ms), verified cache hit by collection. Property enrichment: HTTP 200 (864 ms).
- Negative upstream test used a separate test server configured with unreachable localhost upstream; HTTP 502 was expected.
- The previous cloud test used controlled HTTP mocks for error mapping; this Windows run additionally verified the live public services.
- Temporary application servers and PostgreSQL were stopped at the end.

These are actual AI-assisted test results, not a claim that the student independently ran them. At the time of that December 27 test run, no A3 code was pushed or submitted. The branch existed at the A2 baseline; current Git status is separate. The student must implement/review their own changes, honestly update AI_USAGE.md, and make genuine meaningful commits in accordance with course rules.

Local test logs are saved alongside the standalone test tools under Documents / Real Estate A3 Reference / test-tools.

## December 28, 2026 — committed checkout verification (AI-assisted)

- Re-ran the actual A3 checkout against a fresh isolated PostgreSQL 18.7 database.
- Node automated tests: 14 passed, 0 failed; local homepage HTTP 200 and student ID rendered from private configuration.
- Newman (Postman CLI): 22 requests, 45 assertions, 0 failures after enabling network access. Live Nominatim and Open-Meteo calls succeeded; cache path and failure mapping verified.
- An earlier restricted-network run passed all local Node tests, but three live external operations returned HTTP 502 because the environment lacked outbound access (six assertion failures). The network-enabled rerun passed the full collection.
- No private student ID, credentials or .env file was included in the committed history. The personalized local assessment setup stays separate.