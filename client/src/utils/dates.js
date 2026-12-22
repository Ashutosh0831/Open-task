// Local date as YYYY-MM-DD. toISOString() would give the UTC date instead.
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatDate(date, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', options);
}

export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  return `${formatDate(from, { day: 'numeric', month: 'short' })} – ${formatDate(to)}`;
}
