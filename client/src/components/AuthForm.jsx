import { useState } from 'react';
import Field from './Field';

export default function AuthForm({ title, fields, submitLabel, onSubmit, footer }) {
  const [values, setValues] = useState(Object.fromEntries(fields.map((f) => [f.name, ''])));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-intro">
        <span className="logo">Sweety</span>
        <p>Keep your blood glucose readings in one place.</p>
      </div>
      <form className="card" onSubmit={handleSubmit} noValidate>
        <h1>{title}</h1>
        {error && !error.field && (
          <p className="form-error" role="alert">
            {error.message}
          </p>
        )}
        {fields.map((field) => (
          <Field
            key={field.name}
            {...field}
            value={values[field.name]}
            error={error?.field === field.name ? error.message : null}
            onChange={(e) => {
              setValues({ ...values, [field.name]: e.target.value });
              setError(null);
            }}
          />
        ))}
        <button type="submit" className="primary" disabled={saving}>
          {submitLabel}
        </button>
        <p className="auth-footer">{footer}</p>
      </form>
    </div>
  );
}
