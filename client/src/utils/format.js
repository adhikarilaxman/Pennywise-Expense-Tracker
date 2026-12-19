const getKolkataDateParts = (date = new Date()) => (
  Object.fromEntries(
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
      .formatToParts(date)
      .filter(({ type }) => ['year', 'month', 'day'].includes(type))
      .map(({ type, value }) => [type, value])
  )
);

export const currentMonth = () => {
  const { year, month } = getKolkataDateParts();
  return `${year}-${month}`;
};

export const currentFinancialYear = () => {
  const { year, month } = getKolkataDateParts();
  const startYear = Number(month) >= 4 ? Number(year) : Number(year) - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
};

export const financialYearOptions = (count = 6) => {
  const currentStartYear = Number(currentFinancialYear().slice(0, 4));
  return Array.from({ length: count }, (_, index) => {
    const startYear = currentStartYear - index;
    return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
  });
};

export const dateInputValue = (value = new Date()) => {
  const { year, month, day } = getKolkataDateParts(new Date(value));
  return `${year}-${month}-${day}`;
};

export const formatShortDate = (value) => new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata'
}).format(new Date(value));
