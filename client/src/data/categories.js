export const CATEGORIES = [
  'groceries',
  'rent',
  'auto_cab',
  'mobile_recharge',
  'electricity_bill',
  'upi_transfers',
  'dining',
  'medical',
  'emi',
  'subscriptions',
  'festivals',
  'housing',
  'transportation',
  'food',
  'utilities',
  'healthcare',
  'entertainment',
  'shopping',
  'education',
  'travel',
  'other'
];

const CATEGORY_LABELS = {
  auto_cab: 'Auto/Cab',
  electricity_bill: 'Electricity Bill',
  emi: 'EMI',
  mobile_recharge: 'Mobile Recharge',
  upi_transfers: 'UPI Transfers'
};

export const CATEGORY_COLORS = [
  '#6c73e8',
  '#39a99a',
  '#f3a65b',
  '#e7748e',
  '#628fd5',
  '#a27bd0',
  '#d5a840',
  '#5789a8',
  '#df8050',
  '#8a94a8'
];

export const categoryLabel = (category = '') => CATEGORY_LABELS[category]
  || category.charAt(0).toUpperCase() + category.slice(1);
