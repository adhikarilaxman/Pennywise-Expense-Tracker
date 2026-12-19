const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});

const compactNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 1
});

export const currencySymbol = currencyFormatter
  .formatToParts(0)
  .find((part) => part.type === 'currency').value;

export const formatCurrency = (amount) => currencyFormatter.format(Number(amount));

export const formatCompactCurrency = (amount) => {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return currencyFormatter.format(0);
  }

  const absoluteValue = Math.abs(value);
  const compactUnits = [
    { threshold: 10000000, suffix: 'Cr', divisor: 10000000 },
    { threshold: 100000, suffix: 'L', divisor: 100000 },
    { threshold: 1000, suffix: 'K', divisor: 1000 }
  ];
  const unit = compactUnits.find(({ threshold }) => absoluteValue >= threshold);

  if (!unit) {
    return currencyFormatter.format(value);
  }

  const sign = value < 0 ? '−' : '';
  return `${sign}${currencySymbol}${compactNumberFormatter.format(absoluteValue / unit.divisor)}${unit.suffix}`;
};

export default formatCurrency;
