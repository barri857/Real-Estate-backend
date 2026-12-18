# AI Usage Disclosure

- **Assignment:** Assignment 2 — Web Application Architecture with Express (Variant 12: Real Estate Listings)
- **Student:** Temirgaliyev Nurassyl, SE-2523

## How AI Was Used

- Generated the initial Express 5 MVC project structure (`app.js`, `server.js`, routes, controllers, service, JSON repository, custom middlewares, EJS views, CSS, and `node:test` suite) according to the `A2_Express_Architecture` specification and Variant 12 requirements.
- Reviewed all generated layers to verify strict separation of concerns (no `fs` in controllers, no `req`/`res`/status codes in services, `<%= %>` escaping across all EJS views, and `/properties/new` registered before `/properties/:id`).
- Verified every route, validation rule, business rule, pagination link, and XSS escaping test locally against the running Express 5 server.
