# Real Estate Listings — Assignment 2 (Express 5 Architecture)

- **Student:** Temirgaliyev Nurassyl
- **Group:** SE-2523
- **Variant:** 12 — Real Estate Listings
- **Course:** Web Technologies 2 (Back End)

## How to Run

```bash
npm install
npm start       # http://localhost:3000
npm run dev     # auto-reload with node --watch server.js
npm test        # runs node:test suite (calculator, validator, JSON API)
```

No extra runtime dependencies are used beyond `express` (5.x) and `ejs`.

## Architecture & Layer Rules

The project follows MVC with a service layer and a JSON repository so that only the repository changes when migrating to PostgreSQL in Assignment 3:

| Layer | Files | Responsibility |
| --- | --- | --- |
| App / Entry | `app.js`, `server.js` | `app.js` configures and exports Express; `server.js` calls `listen()` |
| Routes | `routes/*.routes.js` | Mount routers, attach middleware, delegate to controllers |
| Controllers | `controllers/*.controller.js` | Handle `req`/`res`, call services, render EJS or return JSON |
| Services | `services/properties.service.js` | Business rules, filtering, sorting, pagination, UUIDs (no `req`/`res`/HTTP status codes) |
| Repository | `models/properties.repository.js` | Read/write `data/properties.json` with `fs/promises` |
| Middlewares | `middlewares/*.js` | `logger`, `validate(schema)`, `loadProperty`, `notFound`, 4-arg `errorHandler` |
| Views | `views/**/*.ejs` | EJS templates with partials and escaped `<%= %>` output |

## Middleware Order (`app.js`)

1. Parsers (`express.urlencoded`, `express.json`) & static files (`express.static`)
2. Custom request logger (`res.on('finish')` with duration in ms)
3. Routers (`/api`, `/properties`, `/calculator`, `/`)
4. 404 Not Found handler (HTML for pages, JSON for `/api/*`)
5. Central 4-parameter Error Handler (HTML for pages, JSON for `/api/*`)

## Server-Rendered Pages (R4)

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Home page with overview and recent listings | 200 | — |
| `GET` | `/properties` | List with `?q=`, `?type=`, `?dealType=`, `?sort=`, `?order=`, `?page=`, `?limit=` | 200 | 400 |
| `GET` | `/properties/new` | Empty creation form | 200 | — |
| `POST` | `/properties` | Create listing (PRG pattern) | 303 → `/properties/:id?msg=created` | 400, 409 |
| `GET` | `/properties/:id` | Listing details page | 200 | 404 |
| `GET` | `/properties/:id/edit` | Pre-filled edit form | 200 | 404 |
| `POST` | `/properties/:id` | Update listing (PRG pattern) | 303 → `/properties/:id?msg=updated` | 400, 404, 409 |
| `POST` | `/properties/:id/delete` | Delete listing after browser confirmation | 303 → `/properties?msg=deleted` | 404 |
| `GET` | `/calculator` | A1 Mortgage (annuity) calculator | 200 | 400 |
| `GET` | `/about` | Student, group, variant, and architecture info | 200 | — |

## Read-Only JSON Endpoints (R6)

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/properties` | Returns JSON array supporting `q`, `type`, `dealType`, `sort`, `order` | 200 | 400 |
| `GET` | `/api/properties/:id` | Returns single property JSON object | 200 | 404 JSON |
| `GET` | `/api/calculate` | Returns mortgage annuity calculation JSON | 200 | 400 JSON |

## Business Rules (R8)

Enforced strictly in `services/properties.service.js`:

1. **Unique listing rule (`409 Conflict`):** No two properties may share the same case-insensitive `(title, city, dealType)` combination. Checked on both create and update (excluding the current record's ID).
2. **Room count rule (`400 Bad Request`):** Only `apartment` listings may have `0` rooms (studio apartments). `house` and `office` listings must have at least `1` room.

## Bonus Features Included

- **Pagination** on `GET /properties?page=&limit=` with Previous/Next links preserving active search, filter, and sort parameters.
- **Automated test suite** using Node's built-in `node:test` and `node:assert` covering the A1 mortgage calculator, `validate(schema)` middleware, and JSON API endpoints (zero extra dependencies required).

## Screenshots

### Listings with Filters
<img src="screenshots/01_list_with_filters.png" alt="Listings with filters" width="800">

### Create Form with Validation Errors
<img src="screenshots/02_form_with_errors.png" alt="Form with validation errors" width="800">

### Property Details
<img src="screenshots/03_details.png" alt="Property details" width="800">

### 404 Not Found Page
<img src="screenshots/04_404_page.png" alt="404 page" width="800">

### XSS Escaping Test
<img src="screenshots/05_xss_escaping_test.png" alt="XSS escaping test" width="800">



