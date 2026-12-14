const fields = [
  { key: 'price', label: 'Property price', min: 1, max: 1000000000000 },
  { key: 'downPayment', label: 'Down payment', min: 0, max: 100 },
  { key: 'annualRate', label: 'Annual rate', min: 0, max: 100 },
  { key: 'years', label: 'Term', min: 1, max: 50, integer: true }
];

function validate(raw) {
  const values = {};
  const errors = {};
  for (const { key, label, min, max, integer } of fields) {
    const entry = raw[key];
    if (entry == null || entry === '') {
      errors[key] = label + ' is required.';
      continue;
    }
    if (typeof entry !== 'string' || !/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(entry)) {
      errors[key] = 'Enter one number.';
      continue;
    }
    const number = Number(entry);
    if (!Number.isFinite(number) || number < min || number > max) {
      errors[key] = 'Enter a value from ' + min + ' to ' + max + '.';
    } else if (integer && !Number.isInteger(number)) {
      errors[key] = 'Enter a whole number of years.';
    } else {
      values[key] = number;
    }
  }
  return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { fields, validate };
