import { useId } from 'react';

export default function Field({ label, error, children, ...inputProps }) {
  const id = useId();
  const Input = children ? 'select' : 'input';

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      >
        {children}
      </Input>
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
