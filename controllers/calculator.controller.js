'use strict';

const { calculateMortgage } = require('../lib/calculator');

function hasCalculatorParams(query) {
  return ['price', 'downPaymentPercent', 'downPayment', 'annualRate', 'termYears'].some(
    (key) => query[key] !== undefined && query[key] !== ''
  );
}

function extractParams(query) {
  return {
    price: query.price,
    downPaymentPercent:
      query.downPaymentPercent !== undefined && query.downPaymentPercent !== ''
        ? query.downPaymentPercent
        : query.downPayment,
    annualRate: query.annualRate,
    termYears: query.termYears,
  };
}

function calculatorPage(req, res) {
  const params = extractParams(req.query);

  if (!hasCalculatorParams(req.query)) {
    return res.render('calculator', {
      title: 'Mortgage Calculator',
      values: {
        price: '35000000',
        downPaymentPercent: '20',
        annualRate: '14.5',
        termYears: '15',
      },
      result: null,
      error: null,
    });
  }

  try {
    const result = calculateMortgage(params);
    return res.render('calculator', {
      title: 'Mortgage Calculator',
      values: params,
      result,
      error: null,
    });
  } catch (err) {
    return res.status(400).render('calculator', {
      title: 'Mortgage Calculator',
      values: params,
      result: null,
      error: err.message,
    });
  }
}

function calculateApi(req, res) {
  const params = extractParams(req.query);
  const result = calculateMortgage(params);
  res.json(result);
}

module.exports = {
  calculatorPage,
  calculateApi,
};
