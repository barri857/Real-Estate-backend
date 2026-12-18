'use strict';

/**
 * A1 Mortgage (Annuity) Calculator — unchanged pure module.
 * Formula: payment = P * r / (1 - (1 + r)^(-n))
 *   where P = loanAmount, r = annualRate / 100 / 12, n = termYears * 12
 */
function calculateMortgage({ price, downPaymentPercent, annualRate, termYears }) {
  const numPrice = Number(price);
  const numDown = Number(downPaymentPercent);
  const numRate = Number(annualRate);
  const numYears = Number(termYears);

  const errors = [];

  if (!Number.isFinite(numPrice) || numPrice <= 0) {
    errors.push('Property price must be a positive number.');
  }
  if (!Number.isFinite(numDown) || numDown < 0 || numDown >= 100) {
    errors.push('Down payment (%) must be between 0 and less than 100.');
  }
  if (!Number.isFinite(numRate) || numRate < 0 || numRate > 100) {
    errors.push('Annual interest rate (%) must be between 0 and 100.');
  }
  if (!Number.isInteger(numYears) || numYears < 1 || numYears > 50) {
    errors.push('Loan term (years) must be an integer between 1 and 50.');
  }

  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.code = 'BAD_REQUEST';
    err.details = errors;
    throw err;
  }

  const downPaymentAmount = numPrice * (numDown / 100);
  const loanAmount = numPrice - downPaymentAmount;
  const n = numYears * 12;
  const r = numRate / 100 / 12;

  let monthlyPayment;
  if (r === 0) {
    monthlyPayment = loanAmount / n;
  } else {
    monthlyPayment = (loanAmount * r) / (1 - Math.pow(1 + r, -n));
  }

  const totalPaid = monthlyPayment * n;
  const overpayment = totalPaid - loanAmount;
  const warning =
    numDown < 20
      ? 'Down payment is below 20%. Most banks require mortgage insurance or charge a higher rate.'
      : null;

  return {
    price: round2(numPrice),
    downPaymentPercent: round2(numDown),
    downPaymentAmount: round2(downPaymentAmount),
    annualRate: round2(numRate),
    termYears: numYears,
    months: n,
    loanAmount: round2(loanAmount),
    monthlyPayment: round2(monthlyPayment),
    totalPaid: round2(totalPaid),
    overpayment: round2(overpayment),
    warning,
  };
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

module.exports = { calculateMortgage };
