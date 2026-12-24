import { useId, useState } from 'react';

function FieldShell({ id, label, error, hint, required, className = '', children }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && <label className="field-label" htmlFor={id}>{label}{required ? ' *' : ''}</label>}
      {children}
      {hint && !error && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="field-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export default function Input({ label, error, hint, className = '', id: idProp, ...props }) {
  const autoId = useId();
  const id = idProp || autoId;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required} className={className}>
      <input
        id={id}
        className={`field-input ${error ? 'field-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
      />
    </FieldShell>
  );
}

export function Textarea({ label, error, hint, className = '', id: idProp, ...props }) {
  const autoId = useId();
  const id = idProp || autoId;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required} className={className}>
      <textarea
        id={id}
        className={`field-input ${error ? 'field-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
      />
    </FieldShell>
  );
}

export function Select({ label, error, hint, className = '', id: idProp, children, ...props }) {
  const autoId = useId();
  const id = idProp || autoId;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required} className={className}>
      <select
        id={id}
        className={`field-input ${error ? 'field-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

export function Checkbox({ label, error, className = '', ...props }) {
  return (
    <div className={`field ${className}`.trim()}>
      <label className="check-option">
        <input type="checkbox" {...props} />
        <span>{label}</span>
      </label>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export function PasswordInput({ label = 'Password', error, hint, className = '', id: idProp, ...props }) {
  const autoId = useId();
  const id = idProp || autoId;
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required} className={className}>
      <div className="password-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`field-input ${error ? 'field-input-error' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </FieldShell>
  );
}
