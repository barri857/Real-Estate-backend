# Real Estate Listings — Assignment 3

Temirgaliyev Nurassyl · SE-2523 · Variant 12  
Express 5 / EJS / PostgreSQL / Nominatim / Open-Meteo Air Quality

This educational draft extends the live A2 GitHub source at commit `f5ebd00096fab4b193e8fe52ebeef24e5103a310`, retaining the A2 browser pages, validation middleware, mortgage calculator, MVC layers, and styling. The original A2 JSON storage is replaced with PostgreSQL. The variant card specifies agents, properties (agent_id), viewings (property_id, client_email, scheduled_at), Nominatim and Open-Meteo Air Quality. It also requires the original Property fields. The A3 implementation is an AI-assisted reference, organized on the a3 branch; see AI_USAGE.md for the actual assistance.

## Setup (clean local PostgreSQL)

1. Install Node.js 22+ and PostgreSQL 15+; make sure the PostgreSQL service is running.
2. Create a database, for example in pgAdmin or psql, using a normal local PostgreSQL account. Example SQL: `CREATE DATABASE real_estate_a3;`.
3. In this folder run `npm install` (or `npm ci` for the lockfile).
4. Copy `.env.example` to `.env`. Replace the example's username, password, hostname/port and database with the actual local values. Set STUDENT_ID in your private local .env for the required footer and seed record. Do not commit .env or publish the identifier in source.
5. Run `npm run db:setup`. It uses DATABASE_URL, executes schema.sql and seed.sql in a transaction, and closes the pool. No destructive DROP commands are run. Seed data is intended for a fresh database; rerunning the seed leaves deterministic rows in place and recalculates the viewing counters.
6. Run `npm start`, then open http://localhost:3000. The main listing page is http://localhost:3000/properties and JSON list is http://localhost:3000/api/properties.

Use a PostgreSQL client role permitted to create tables and indexes. On Windows PowerShell, `Copy-Item .env.example .env`; on Bash, `cp .env.example .env`.

## ER diagram (R1)

```mermaid
erDiagram
  AGENTS ||--o{ PROPERTIES : lists
  AGENTS ||--o{ VIEWINGS : hosts
  PROPERTIES ||--o{ VIEWINGS : receives
  AGENTS {
    uuid id PK
    text name
    text email UK
    timestamptz created_at
  }
  PROPERTIES {
    uuid id PK
    uuid agent_id FK
    text title
    text type
    text city
    text address
    numeric area_m2
    int rooms
    numeric price
    text deal_type
    text description
    int viewing_count
    timestamptz created_at
    timestamptz updated_at
  }
  VIEWINGS {
    uuid id PK
    uuid property_id FK
    uuid agent_id FK
    text client_email
    timestamptz scheduled_at
    timestamptz created_at
  }
```

The variant names exactly three tables. It requires a listing agent for every property and viewings for each property. Since R1 also explicitly demands an M:N relationship, the viewing table includes a **viewing host agent** foreign key (a design addition, not a field that was explicitly named in the card). One agent lists many properties (1:N). Each property can have many viewings (1:N); each host may handle many properties, and a property may be shown by multiple hosts (M:N through viewings). The host defaults to the property's listing agent when omitted. Hosts can differ from listing agents. Example: two seeded viewings of the Expo property have different host agents, and the first host also has a viewing of another property.

All IDs are uuid with gen_random_uuid() default. Three tables have created_at timestamptz NOT NULL DEFAULT now(). The relationships use ON DELETE RESTRICT: do not accidentally lose viewings or listings when an agent or property is deleted. DELETE of a referenced property returns 409. The schema enforces area >10, positive price, rooms 0–20, enums for type/deal type, studio room rule and other checks. Case-insensitive title + city + deal type uniqueness implements A2's duplicate rule. Each property or host can have only one viewing starting at the same timestamp. This is an equal-start-time rule, not a duration/overlap scheduler. There is an index for each foreign key, plus indexes on title/city/type/appointment date.

Seed inserts five fictional agents (one bears student name), ten A2 properties, and six fictional viewings. Emails use .test domains, not real customers. Some seeded addresses are general public place descriptions for the external API exercise, not verified private addresses.

## Data layer (R2–R4)

`db/pool.js` is the sole pool for the process and uses node-postgres (pg). pg is appropriate because SQL is visible and easy to explain during defense; it uses query parameters for user data. On SIGINT/SIGTERM server stops accepting connections and closes the pool. There is one separate setup script process with its own short-lived pool.

Original MVC paths remain in place. The properties repository now runs PostgreSQL queries, including one JOIN-based detail query. A2's service still owns validation/business rules, but list pagination/filtering moved into SQL, and duplicate enforcement moved to the database so simultaneous calls cannot bypass it. Controllers gained JSON CRUD and metadata in the list response because R5 changes A2's read-only JSON array contract. EJS views have only small address/agent/counter changes and keep the previous forms, pages, layout and calculator; HTML create uses a default seeded agent, edit preserves its existing agent if no API agentId supplied. Agent selection can be specified in JSON.

User values bind to $1, $2, etc. ORDER BY identifiers cannot be supplied as parameters; `models/properties.repository.js` maps sort names to a fixed whitelist and direction to ASC/DESC, never inserts raw user input. Search is a literal case-insensitive substring across listing fields, using bound q with strpos. The title/city indexes meet the search-column index requirement, but ordinary B-tree indexes generally cannot accelerate arbitrary substring expressions; planner may choose a sequential scan in this small table. A trigram or full-text index could improve this in a later production version.

Detail SQL shape: SELECT properties + listing agent JSON + jsonb_agg(viewings) FROM properties JOIN agents LEFT JOIN viewings WHERE p.id=$1 GROUP BY p.id,a.id. LEFT JOIN keeps properties that have no viewings, producing an empty array. One query, no N+1. Numeric price and area are cast to float8 in this educational JSON interface to match A2 number types; the database stores exact numeric values. Monetary calculations beyond the existing calculator would use decimal or integer minor units in a production app.

Error middleware maps unique 23505 →409; foreign key 23503 (or restrict_violation 23001 on newer PostgreSQL versions) →409 on restricted delete or 400 for unknown reference; CHECK 23514 →400; invalid UUID syntax 22P02 →400; NOT NULL 23502 →400. Invalid UUIDs are normally rejected first by the service. Raw database messages are logged but never returned; public errors are generic. This is an unauthenticated course demonstration only, not a deployed customer-facing CRM.

## API (R5)

Base URL http://localhost:3000

| Method | Path | Success |
|---|---|---|
| GET | /api/properties?q=Astana&type=apartment&sort=price&order=asc&page=1&limit=5 | 200 { data, meta:{page,limit,total} } |
| GET | /api/properties/:id | 200 property with agent, viewings |
| POST | /api/properties | 201 row + Location header |
| PUT | /api/properties/:id | 200 updated row |
| DELETE | /api/properties/:id | 204, empty |
| GET | /api/properties/:id/viewings | 200 array |
| POST | /api/properties/:id/viewings | 201 viewing |
| GET | /api/reports/viewings-by-agent?from=2027-01-01&to=2027-01-31 | 200 array |
| GET | /api/external/location?q=Astana | 200 cleaned location + air quality |
| GET | /api/properties/:id?include=external | 200 property with location/air-quality enrichment |
| GET | /api/calculate?... | A2 calculator, remains available |

For a UUID error expect 400; correctly formatted missing UUID →404. Body validation →400. Duplicate title/city/deal type or viewing slot →409. Delete of a row with viewings →409. External invalid query →400, missing result →404, unavailable or invalid upstream JSON →502, timeout →504.

Example property POST/PUT body (all core editable A2 fields required; optional agentId defaults on creation and is preserved on update, address and description may be empty):

```json
{
  "title": "Practice listing",
  "type": "apartment",
  "city": "Astana",
  "address": "Mangilik El Avenue",
  "areaM2": 50,
  "rooms": 2,
  "price": 35000000,
  "dealType": "sale",
  "description": "Fictional practice listing"
}
```

Viewing body:

```json
{
  "clientEmail": "client@example.test",
  "scheduledAt": "2027-03-20T10:00:00+05:00"
}
```

The optional agentId for a viewing selects a different host; it is validated and foreign-key checked. The default listing agent is 11111111-1111-4111-8111-000000000001. Other seeded IDs are listed in db/seed.sql. The report returns each agent's ID.

## Transaction (R6)

File: models/viewings.repository.js. On POST /api/properties/:id/viewings:

1. Obtain one client from the pool and BEGIN.
2. SELECT the property FOR UPDATE so concurrent bookings for that property serialize.
3. UPDATE property viewing_count = viewing_count + 1.
4. INSERT viewing, using the property and host; database uniqueness constraints also prevent the same start time for a specific property or host.
5. COMMIT if both writes succeed, otherwise ROLLBACK; always release the client.

Demonstration: create one viewing and GET the parent. The counter is 1. Repeat the same scheduledAt on the same property; update executes first, insert fails with 23505, and both writes rollback. GET again: counter and viewing length remain 1. Node test also sends two concurrent bookings for one slot; exactly one should succeed.

The counter exists to provide a visible two-table transaction for R6. It is consistent for the supported booking path and the seed recalculates it. No child delete or update API is exposed in this assignment; any future child modification must keep the count correct in a transaction.

## Report (R7)

```sql
SELECT a.id AS "agentId", a.name,
       COUNT(v.id)::int AS "viewingCount",
       COUNT(DISTINCT v.property_id)::int AS "propertiesViewed"
FROM agents a
LEFT JOIN viewings v ON v.agent_id = a.id
  AND ($1::timestamptz IS NULL OR v.scheduled_at >= $1)
  AND ($2::timestamptz IS NULL OR v.scheduled_at <= $2)
GROUP BY a.id, a.name
ORDER BY "viewingCount" DESC, a.name, a.id;
```

Optional date bounds are YYYY-MM-DD, interpreted in Astana UTC+05 for inclusive local days. Applying date filters to the JOIN instead of WHERE retains agents without viewings. COUNT(v.id) returns 0 for an empty group, rather than counting the empty outer-join row.

## External API (R8)

`services/location.client.js` uses global fetch and AbortSignal.timeout(5000) per upstream request. Two server-side requests:
- Nominatim search (address text → latitude/longitude and label), custom application User-Agent. Public usage restrictions: max one request per second, no autocomplete, no bulk/systematic scraping, attribution, caching; the app serializes and spaces calls by 1.1s. Never send client personal contact details; only public location test data. See [usage policy](https://operations.osmfoundation.org/policies/nominatim/) and [search documentation](https://nominatim.org/release-docs/latest/api/Search/). For a real commercial product, choose suitable compliant geocoder infrastructure.
- Open-Meteo Air Quality (coordinates → current AQI, PM2.5, PM10 and time). This is model-estimated area air quality, not a sensor inside a property. See [API documentation](https://open-meteo.com/en/docs/air-quality-api). Attribution to Open-Meteo/CAMS is included.

Both base URLs and Nominatim User-Agent are set through .env; optional key is read from OPEN_METEO_API_KEY; no secret is embedded or sent to the browser. Set a suitable identifying User-Agent for your own app. No provider key is required for the educational public endpoints as specified. Response has eight cleaned fields: location, latitude, longitude, airQualityIndex, pm25UgM3, pm10UgM3, measuredAtUtc, source. The coordinates are rounded on the server and AQI is rounded to an integer; time is model output UTC. No huge raw upstream payload is exposed. User input is checked before calling upstream. Errors are mapped to 400/404/502/504. Call the read enrichment in the endpoint table; it uses persisted property address and city, rather than user-entered arbitrary data at that step.

A Map caches successful full results for 10 minutes; simultaneous identical calls share in-flight work. The first GET /api/external/location?q=Astana has X-Cache: MISS; the identical second call has X-Cache: HIT and should be faster, with no additional provider calls. A mock-upstream test verifies exact request count. Cache expires by time and is bounded; no failure is cached. It does not survive restarts. Neither optional bonus (persistent cache or migrations) was claimed.

## Postman (R9)

Import both JSON files in postman/, select the environment, then use the Collection Runner. Main server should run on port 3000. Collection creates a new listing with a uniquely generated title, automatically stores its ID in collection variables, uses the ID in later reads/updates/viewing, checks rollback, and creates a second unreferenced listing to demonstrate 204 DELETE. The first listing has a viewing and remains to demonstrate the RESTRICT policy; reset a disposable test DB or use different fresh titles for subsequent runs.

For the intentional 502 negative, run a second app instance with the same seeded demonstration database and a broken upstream URL, without touching the normal instance. Bash:
```sh
PORT=3001 NOMINATIM_BASE_URL=http://127.0.0.1:1 npm start
```
PowerShell (separate terminal):
```powershell
$env:PORT="3001"; $env:NOMINATIM_BASE_URL="http://127.0.0.1:1"; npm start
```
Select the provided Postman environment with failureBaseUrl=http://localhost:3001. Never allow the client to supply arbitrary upstream URLs (that would introduce an SSRF risk). Changing the configured server environment is safer.

Live external requests require network access and actual public API availability. The automated Node test uses controlled HTTP upstream fixtures, not invented results claimed to be live.

## Tests and submission

Create a disposable database ending in _test, such as real_estate_a3_test; set DATABASE_URL to it in the test shell or a disposable .env. Run npm run db:setup then npm test. Integration tests require the suffix to reduce accidental production writes. They exercise PostgreSQL constraints, API CRUD, pagination, invalid UUID, missing row, real transactional rollback and concurrent conflicts; the external tests use local HTTP fixtures for repeatability. A2 calculator tests remain.

R1–R9 implementation is supplied as a draft for student review. The assignment additionally requires 10 meaningful commits, branch a3, PR merged into main, tag a3-final, and an LMS repository link/tag/zip. The December 28 commits are a single-session organization of the reference; verify actual GitHub PR, tag and Moodle status separately. Review this code, try it against your own PostgreSQL and verify the public endpoints in Postman first. Commit real reviewed changes yourself, one meaningful step at a time. Do not invent or backdate history or claim testing you did not perform. The final ZIP excludes node_modules, .env, .git and old A2 screenshots; npm install/ci restores dependencies. See DEFENSE_GUIDE.md and AI_USAGE.md.
