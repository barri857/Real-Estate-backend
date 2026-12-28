# Assignment 3 — Defense guide

## Preparation

1. Run PostgreSQL. Set DATABASE_URL and then npm run db:setup and npm start.
2. Open Postman and import the collection and environment. Keep terminal logs visible.
3. Open db/schema.sql, models/properties.repository.js, models/viewings.repository.js, models/agents.repository.js, services/location.client.js and middlewares/error-handler.js.
4. Run the collection in order; if live external service is unavailable, explain it honestly and use the deterministic Node tests to demonstrate the client. Do not claim a mocked HTTP request was a live Nominatim or Open-Meteo call.

## A simple script to explain the project

"I built a real estate listings application in Express and EJS in Assignment 2. In Assignment 3, the storage is no longer a JSON file. I use PostgreSQL through the pg package. There are three tables: agents, properties, and viewings.

An agent can list many properties. Every property can receive many viewings. Viewings also reference the hosting agent, so agents and properties have a many-to-many relation for viewings. A property's listing agent and a viewing's host can be different.

The repository runs SQL. The service validates rules and prepares data. The controller handles the HTTP request and response. The router decides what controller runs. The EJS pages still use the service, so changing storage did not require rewriting the whole website."

## Required walkthrough: GET details and two failure cases

GET /api/properties/a1f2c3d4-1001-4b8e-9a10-000000000001

"load-property middleware checks the ID using the service. The repository makes a parameterized SQL query with a JOIN to agents and a LEFT JOIN to viewings. The selected columns become object properties; the aggregate produces the viewings array. If no viewings exist, COALESCE returns an empty JSON array, not null. A correctly formatted unknown UUID returns 404, while an invalid UUID gives 400."

Try:
- GET /api/properties/not-a-uuid → 400.
- GET /api/properties/00000000-0000-4000-8000-000000000000 → 404.

## SQL and JS concepts

- CREATE TABLE: creates the database structure. In db/schema.sql, id is a UUID primary key. It cannot repeat or be null.
- FOREIGN KEY: properties.agent_id must refer to an existing agents.id. PostgreSQL rejects unknown references.
- UNIQUE: no duplicate agent email or case-insensitive listing title/city/deal type. For viewing times, the same property or host cannot have two viewings starting at exactly the same time.
- CHECK: database protects the data even when validation has a bug. Area >10, price >0, room count between 0 and 20, allowed property types, etc.
- NOT NULL: value must exist.
- DEFAULT now(): database adds time when a row is created.
- ON DELETE RESTRICT: if a property has related viewings, deleting it would harm history, so the database refuses. CASCADE would delete related rows automatically; SET NULL would preserve the related row with the foreign-key field set to null (requires nullable FK).
- Index: search aid that costs disk space and additional updates when inserting/changing data. Each foreign key has an index; a date index supports scheduling/report work. The title/city indexes exist but an arbitrary substring search may scan the table; don't claim it always uses the index.
- SQL injection: unsafe concatenation like SELECT ... WHERE title = ' plus user input can let SQL syntax change. Query with $1 and parameter array treats the value as data. ORDER BY cannot bind a column identifier with $1, so the repository maps fixed valid names to trusted SQL.
- pg Pool: reusable network connections, not new connections for each query. One instance, close on shutdown with pool.end().
- async/await: wait for promises without manually using .then chains; Express 5 passes rejected async handler promises to central error handler.
- UUID: globally unique identifier format; a random generated version is used by default.

## Demonstrate transaction (R6)

1. Create a property (collection step 03).
2. Create a viewing. GET parent. Explain seeing viewingCount 1.
3. Try a second viewing with same start time for same property. The transaction updates the counter first, then INSERT violates UNIQUE.
4. Observe 409. GET parent again. Counter is still 1, only one viewing exists. ROLLBACK reversed the first statement too.
5. Explain SELECT FOR UPDATE locks this property while transaction runs. Concurrent attempts can't overwrite the counter; host and property unique constraints still guard the slot.

ACID:
- Atomicity: all statements succeed or all undo.
- Consistency: constraints and transaction leave data following the defined rules.
- Isolation: concurrent transactions are controlled; locking prevents conflicting work on the same parent.
- Durability: committed data is persisted by the database under its configured guarantees.

## Explain report (R7)

GET /api/reports/viewings-by-agent?from=2027-01-01&to=2027-01-31

"The report LEFT JOINs agents to viewings. GROUP BY collects records for each agent. COUNT(v.id) counts assigned viewings; COUNT(DISTINCT v.property_id) counts distinct properties shown. We use a LEFT JOIN because we want agents with zero bookings too, not just agents with a match. JOIN condition contains the date filter so empty groups aren't removed."

INNER JOIN requires a match. LEFT JOIN returns rows from left table even when no right table matches.

## Explain upstream API (R8)

GET /api/external/location?q=Astana

"Nominatim receives a location and returns coordinates. Open-Meteo Air Quality receives coordinates and returns current modeled air data. The Node server calls both using fetch. We check response.ok and parse JSON safely. The API cleans the result down to eight fields; AQI and coordinates are rounded by the server. The base URLs are environment variables. The browser doesn't see provider secrets or call external services directly."

"Each request has a 5-second timeout. 400 is invalid input before fetch. 404 means location/data not found. 502 means upstream dependency failed or returned invalid data. 504 means a timeout. A general 500 represents an internal app problem, not the same cause."

"Successful results stay in a Map for ten minutes. First call MISS, second identical call HIT. The app skips both providers on a cache hit; the automated test counts requests. Public Nominatim requires identifying User-Agent and strict request rate limits/caching—no autocomplete or bulk queries."

Use GET /api/properties/:id?include=external to show domain enrichment. Note air quality from Open-Meteo is modeled, not a sensor in the building.

## What to practice if teacher asks for live changes

- Add optional parking count: add column in schema with default and CHECK >=0, update seed, SQL repository SELECT/INSERT/UPDATE and propertySchema; on existing disposable DB use an appropriate ALTER TABLE. Test bad and good values.
- Add a report filter: add another optional bound parameter, validate it before query, use in JOIN as appropriate. Do not interpolate raw input.
- Timeout exercise: in services/location.client.js change AbortSignal.timeout(5000) to 1000 only in a local test copy and run with slow fixture. Restore original code afterwards. Existing automated test simulates a slow response.
- Viewing filter exercise: schema has no status field in this variant. Add a date or email filter to repository/service with parameterized SQL, or add a new constrained status column if explicitly asked.

## Important honest distinction

This is a learning draft; read each file and be able to explain its decisions in your own words. The remote branch, tag and minimum ten real commits are still student work. Do not tell your teacher that you wrote or tested something you have not reviewed. AI_USAGE.md is part of the submission requirement.
