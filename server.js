'use strict';

const app = require('./app');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Real Estate Listings (Variant 12) running at http://localhost:${PORT}`);
});
