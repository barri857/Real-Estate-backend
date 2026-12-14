function calculateMortgage(input) {
  const loanAmount = input.price * (1 - input.downPayment / 100);
  const rate = input.annualRate / 1200;
  const months = input.years * 12;
  let monthlyPayment = loanAmount / months;
  if (rate > 0) {
    monthlyPayment = loanAmount * rate / (-Math.expm1(-months * Math.log1p(rate)));
  }
  const totalPaid = monthlyPayment * months;
  const overpayment = totalPaid - loanAmount;
  const category = input.downPayment < 20 ? 'Down payment below 20%' : 'Down payment at least 20%';
  return { loanAmount, monthlyPayment, totalPaid, overpayment, category };
}
module.exports = { calculateMortgage };
