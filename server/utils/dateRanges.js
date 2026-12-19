const IST_OFFSET = '+05:30';
const DAY_MS = 24 * 60 * 60 * 1000;

const istMidnight = (date) => new Date(`${date}T00:00:00${IST_OFFSET}`);

export const getIstMonthBounds = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const nextMonthString = String(nextMonth).padStart(2, '0');

  return {
    start: istMidnight(`${month}-01`),
    end: istMidnight(`${nextYear}-${nextMonthString}-01`)
  };
};

export const getFinancialYearBounds = (financialYear) => {
  const startYear = Number(financialYear.slice(0, 4));
  return {
    start: getIstMonthBounds(`${startYear}-04`).start,
    end: getIstMonthBounds(`${startYear + 1}-04`).start
  };
};

export const getFinancialYearMonths = (financialYear) => {
  const startYear = Number(financialYear.slice(0, 4));

  return [
    ...Array.from({ length: 9 }, (_, index) =>
      `${startYear}-${String(index + 4).padStart(2, '0')}`
    ),
    ...Array.from({ length: 3 }, (_, index) =>
      `${startYear + 1}-${String(index + 1).padStart(2, '0')}`
    )
  ];
};

export const getIstDateBounds = (startDate, endDate) => ({
  start: startDate ? istMidnight(startDate) : undefined,
  end: endDate ? new Date(istMidnight(endDate).getTime() + DAY_MS) : undefined
});
