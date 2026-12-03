export function formatPaiseToINR(paise = 0) {
  const safePaise = Number.isInteger(paise) ? paise : Math.round(Number(paise) || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safePaise / 100);
}

export function rupeesToPaise(input) {
  const normalized = String(input ?? '').trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) return null;

  const rupees = Number.parseInt(match[1], 10);
  const paisePart = (match[2] || '').padEnd(2, '0');
  const paise = Number.parseInt(paisePart || '0', 10);
  const total = rupees * 100 + paise;

  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

export function paiseToRupeesInput(paise = 0) {
  const safePaise = Number.isInteger(paise) ? paise : Math.round(Number(paise) || 0);
  const rupees = Math.floor(safePaise / 100);
  const rem = String(safePaise % 100).padStart(2, '0');
  return rem === '00' ? String(rupees) : `${rupees}.${rem}`;
}
