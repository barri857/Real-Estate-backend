'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMortgage } = require('../lib/calculator');

test('calculateMortgage computes standard annuity mortgage correctly', () => {
  const result = calculateMortgage({
    price: 30000000,
    downPaymentPercent: 20,
    annualRate: 12,
    termYears: 10,
  });

  assert.equal(result.loanAmount, 24000000);
  assert.equal(result.months, 120);
  assert.equal(result.warning, null);
  assert.equal(result.monthlyPayment, 344330.28);
  assert.ok(result.totalPaid > result.loanAmount);
  assert.ok(result.overpayment > 0);
});

test('calculateMortgage warns when down payment is below 20%', () => {
  const result = calculateMortgage({
    price: 20000000,
    downPaymentPercent: 10,
    annualRate: 10,
    termYears: 15,
  });

  assert.equal(result.loanAmount, 18000000);
  assert.ok(typeof result.warning === 'string' && result.warning.includes('20%'));
});

test('calculateMortgage handles 0% annual interest rate without division by zero', () => {
  const result = calculateMortgage({
    price: 12000000,
    downPaymentPercent: 0,
    annualRate: 0,
    termYears: 10,
  });

  assert.equal(result.monthlyPayment, 100000);
  assert.equal(result.overpayment, 0);
});

test('calculateMortgage throws BAD_REQUEST on invalid inputs', () => {
  assert.throws(
    () =>
      calculateMortgage({
        price: -100,
        downPaymentPercent: 110,
        annualRate: 12,
        termYears: 0,
      }),
    (err) => err.code === 'BAD_REQUEST'
  );
});
