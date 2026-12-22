import { useState } from 'react';
import { today } from '../utils/dates';
import { SLOTS } from '../utils/slots';
import { validateReading } from '../utils/validateReading';
import Field from './Field';

// Used for both adding and editing. Pass `reading` to edit an existing one.
export default function ReadingForm({ reading, onSave, onCancel }) {
  const [values, setValues] = useState({
    date: reading?.date ?? today(),
    slot: reading?.slot ?? SLOTS[0].id,
    value: reading ? String(reading.value) : '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateReading(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSave({ ...values, value: Number(values.value) });
      if (!reading) setValues({ ...values, value: '' });
    } catch (err) {
      setErrors({ [err.field || 'form']: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card reading-form" onSubmit={handleSubmit} noValidate>
      <h2>{reading ? 'Edit reading' : 'Add a reading'}</h2>
      {errors.form && (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <Field
        label="Date"
        name="date"
        type="date"
        max={today()}
        value={values.date}
        onChange={handleChange}
        error={errors.date}
      />
      <Field
        label="Time slot"
        name="slot"
        value={values.slot}
        onChange={handleChange}
        error={errors.slot}
      >
        {SLOTS.map((slot) => (
          <option key={slot.id} value={slot.id}>
            {slot.label}
          </option>
        ))}
      </Field>
      <Field
        label="Glucose (mg/dl)"
        name="value"
        inputMode="numeric"
        autoComplete="off"
        placeholder="40 to 600"
        value={values.value}
        onChange={handleChange}
        error={errors.value}
        autoFocus={Boolean(reading)}
      />
      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {reading ? 'Save changes' : 'Add reading'}
        </button>
        {reading && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
