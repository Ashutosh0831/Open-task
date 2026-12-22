import { today } from './dates';

// Same rules as the API, so simple mistakes are caught before sending anything.
export function validateReading({ date, value }) {
  const errors = {};

  if (!date) errors.date = 'Please choose a date.';
  else if (date > today()) errors.date = 'Date cannot be in the future.';

  const text = String(value).trim();
  if (!text) errors.value = 'Please enter a glucose value.';
  else if (!/^\d+$/.test(text) || Number(text) < 40 || Number(text) > 600) {
    errors.value = 'Value must be between 40 and 600 mg/dl.';
  }

  return errors;
}
