const ApiError = require('./ApiError');
const { isValidDate } = require('./dates');
const { SLOTS } = require('./slots');

const MIN_VALUE = 40;
const MAX_VALUE = 600;

function validateReading(body, today) {
  const { date, slot, value } = body || {};

  if (!date) throw new ApiError(400, 'Please choose a date.', 'date');
  if (!isValidDate(date)) throw new ApiError(400, 'Please enter a valid date.', 'date');
  if (date > today) throw new ApiError(400, 'Date cannot be in the future.', 'date');

  if (!Object.hasOwn(SLOTS, slot)) {
    throw new ApiError(400, 'Please choose a time slot.', 'slot');
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    throw new ApiError(400, 'Please enter a glucose value.', 'value');
  }
  const isWholeNumber = /^\d+$/.test(String(value).trim());
  const number = Number(value);
  if (!isWholeNumber || number < MIN_VALUE || number > MAX_VALUE) {
    throw new ApiError(400, `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`, 'value');
  }

  return { date, slot, value: number };
}

module.exports = validateReading;
