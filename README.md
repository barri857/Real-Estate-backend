# Real Estate Listings

Variant 12 · Assignment 1

Temirgaliyev Nurassyl · SE-2523

## Run

Use Node.js 24 or newer. Run npm install, npm test and npm start. Open http://127.0.0.1:3000/. PORT defaults to 3000.

## Calculation

Enter price, downPayment (%), annualRate (%) and years. The monthly payment uses the annuity formula. A zero interest rate divides the loan equally over all months. Total paid covers loan payments. The down payment is separate. Contributions below 20% show a warning.

## HTTP endpoints

| Method | Path | Response |
| --- | --- | --- |
| GET | `/` | 200 HTML form |
| GET | `/style.css` | 200 CSS |
| POST | `/calculate` | Send four URL-encoded fields. 200 HTML result, 400 form with all field errors, 413 above 10 KB, 415 for other media types |
| GET | `/api/calculate` | Send the same four query parameters. 200 JSON with input, result and calculation time, or 400 JSON with field errors |
| GET | `/api/history?limit=10` | 200 newest-first JSON array. Limit from 1 to 100, default 20. Invalid limits return 400 |
| DELETE | `/api/history` | Clear history and return 204 with an empty body |
| GET | `/history` | 200 HTML with the latest 10 calculations |
| GET | `/about` | 200 HTML with the author, group, variant and domain |

Unknown paths return 404. Unsupported methods on known paths return 405 with an `Allow` header. A storage error returns a generic 500 response and is logged on the server.


## Decisions

The calculator is a pure function. Validation runs on both client and server. History writes use a queue and atomic file replacement. Numeric limits are chosen for this educational calculator because the variant does not specify them.

## Screenshots

![Mortgage form](screenshots/form.png)

![Mortgage result](screenshots/result.png)

![Validation error](screenshots/validation.png)
