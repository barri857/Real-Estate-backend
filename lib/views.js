const student = require('../student.json');

function escape(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function page(title, body) {
  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(title)} | Real Estate</title>
    <link rel="stylesheet" href="/style.css">
  </head>
  <body>
    <main>${body}</main>
    <footer>
      <a href="/">Calculator</a> · <a href="/history">History</a> · <a href="/about">About</a>
      <p>${escape(student.fullName)} · ${escape(student.group)}</p>
    </footer>
  </body>
  </html>`;
}

function form(html, raw = {}, errors = {}) {
  const slots = {};
  for (const name of ['price', 'downPayment', 'annualRate', 'years']) {
    const value = raw[name] ?? '';
    const type = Number.isFinite(Number(value)) ? 'number' : 'text';
    slots[name] = `type="${type}" value="${escape(value)}"`;
    slots[name + 'Error'] = '';

    if (errors[name]) {
      slots[name] += ` aria-invalid="true" aria-describedby="${name}-error"`;
      slots[name + 'Error'] = `<small id="${name}-error">${escape(errors[name])}</small>`;
    }
  }
  const filled = html.replace(/{{(\w+)}}/g, (_, key) => slots[key]);
  return page('Calculator', filled);
}

function money(value) {
  return value.toLocaleString('en', { maximumFractionDigits: 2 }) + ' KZT';
}

function result({ input, result }) {
  return page('Mortgage result', `<h1>Mortgage estimate</h1><section>
    <p>Property price: ${money(input.price)}</p>
    <p>Down payment: ${input.downPayment}% · Annual rate: ${input.annualRate}% · Term: ${input.years} years</p>
    <p><strong class="${input.downPayment < 20 ? 'warning' : ''}">${result.category}</strong></p>
    <p>Loan amount: ${money(result.loanAmount)}</p>
    <h2>Monthly payment: ${money(result.monthlyPayment)}</h2>
    <p>Total loan payments: ${money(result.totalPaid)}</p>
    <p>Overpayment: ${money(result.overpayment)}</p>
    <a href="/">Calculate again</a> · <a href="/history">Last 10 calculations</a>
  </section>`);
}

function history(rows) {
  let items = '';
  for (const row of rows) {
    const date = new Date(row.createdAt).toUTCString();
    items += `<li>${date} · ${escape(row.input.price)} KZT property · ${money(row.result.monthlyPayment)}</li>`;
  }
  return page('History', `<h1>Last 10 calculations</h1>
    <section>${items ? '<ol>' + items + '</ol>' : 'No calculations yet.'}</section>`);
}

function about() {
  return page('About', '<h1>Real Estate</h1><section>Web Technologies 2 · Assignment 1 · Variant 12</section>');
}

module.exports = { page, form, result, history, about };
