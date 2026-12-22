// Dates are passed around as 'YYYY-MM-DD' strings everywhere.

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // rejects things like 2026-02-31, which JS would roll over to March
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    date.getUTCFullYear() >= 1900
  );
}

// "Today" depends on where the user is, not where the server is.
function todayIn(timeZone) {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...options, timeZone: timeZone || 'UTC' }).format();
  } catch {
    return new Intl.DateTimeFormat('en-CA', { ...options, timeZone: 'UTC' }).format();
  }
}

function monthToDate(date) {
  return { from: `${date.slice(0, 8)}01`, to: date };
}

function previousMonth(date) {
  const [year, month] = date.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 2, 1));
  // day 0 of the selected month is the last day of the one before
  const last = new Date(Date.UTC(year, month - 1, 0));
  return {
    from: first.toISOString().slice(0, 10),
    to: last.toISOString().slice(0, 10),
  };
}

module.exports = { isValidDate, todayIn, monthToDate, previousMonth };
