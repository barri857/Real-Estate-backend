const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMortgage } = require('../lib/calculator');
const cases = [
  ['zero rate', 1000000, 20, 0, 10, 800000, 6666.666666666667],
  ['standard annuity', 100000, 0, 6, 30, 100000, 599.5505251527569],
  ['one-year loan', 12000, 0, 12, 1, 12000, 1066.185464140100],
  ['below warning boundary', 100000, 19.99, 0, 1, 80010, 6667.5],
  ['warning boundary', 120000, 20, 0, 1, 96000, 8000],
  ['fully paid', 100000, 100, 5, 10, 0, 0],
  ['longest term', 600000, 0, 0, 50, 600000, 1000]
];
for (const [name, price, downPayment, annualRate, years, loan, monthly] of cases) {
  test(name, () => {
    const result = calculateMortgage({price, downPayment, annualRate, years});
    assert.ok(Math.abs(result.loanAmount - loan) < 0.000001);
    assert.ok(Math.abs(result.monthlyPayment - monthly) < 0.000001);
    assert.ok(Math.abs(result.totalPaid - monthly * years * 12) < 0.001);
    assert.ok(Math.abs(result.overpayment - (result.totalPaid - loan)) < 0.001);
    assert.equal(result.category, downPayment < 20 ? 'Down payment below 20%' : 'Down payment at least 20%');
  });
}
