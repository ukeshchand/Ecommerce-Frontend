import { useState } from 'react';
import { adminSettingsApi } from '../../api/admin';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import Input, { Checkbox, Textarea } from '../ui/Input';
import Markdown from '../common/Markdown';
import { InlineError } from '../common/Feedback';
import { fieldErrors } from '../../utils/errors';
import { isEmail, isMoney, isSafeUrl } from '../../utils/validation';

const toDraft = (field, value) => {
  if (field.type === 'bool') return Boolean(value);
  if (value === null || value === undefined) return '';
  return String(value);
};

function validateField(field, value) {
  if (field.type === 'bool') return null;
  const v = String(value).trim();
  if (!v) return field.required ? `${field.label} is required.` : null;
  if (field.max && v.length > field.max) return `Max ${field.max} characters.`;
  switch (field.type) {
    case 'email': return isEmail(v) ? null : 'Enter a valid email address.';
    case 'url': return isSafeUrl(v) ? null : 'Enter a full URL starting with https://';
    case 'money': return isMoney(v) ? null : 'Enter an amount like 100 or 99.50.';
    case 'number': {
      const n = Number(v);
      if (!Number.isFinite(n)) return 'Enter a number.';
      if ((field.min !== undefined && n < field.min) || (field.max !== undefined && n > field.max)) return `Between ${field.min} and ${field.max}.`;
      return null;
    }
    default: return null;
  }
}

/** API value for a field: booleans as JSON booleans, numbers as numbers, empty nullable money as null. */
function toApiValue(field, draft) {
  if (field.type === 'bool') return Boolean(draft);
  const v = String(draft).trim();
  if (field.type === 'number') return Number(v);
  if (field.type === 'money') return v === '' ? null : v;
  return v; // "" clears optional text fields
}

function MarkdownField({ field, value, onChange, error }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="field">
      <div className="markdown-field-head">
        <span className="field-label">{field.label}</span>
        <button type="button" className="link-btn" onClick={() => setPreview((p) => !p)} aria-pressed={preview}>{preview ? 'Edit' : 'Preview'}</button>
      </div>
      {preview
        ? <div className="markdown-preview">{value.trim() ? <Markdown source={value} /> : <p className="muted">Nothing to preview.</p>}</div>
        : <Textarea aria-label={field.label} rows={10} maxLength={field.max} value={value} onChange={(e) => onChange(e.target.value)} error={error} hint={`${value.length.toLocaleString()}/${field.max.toLocaleString()} · Markdown: # heading, **bold**, *italic*, - list, [link](https://…)`} />}
    </div>
  );
}

export default function SettingsGroupForm({ group, initial, onSaved }) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => Object.fromEntries(group.fields.map((f) => [f.key, toDraft(f, initial?.[f.key])])));
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction((body) => adminSettingsApi.updateGroup(group.key, body));

  const set = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    group.fields.forEach((f) => {
      const msg = validateField(f, draft[f.key]);
      if (msg) next[f.key] = msg;
    });
    setErrors(next);
    if (Object.keys(next).length) return;

    // Only send the fields that changed.
    const body = {};
    group.fields.forEach((f) => {
      const before = toDraft(f, initial?.[f.key]);
      const after = f.type === 'bool' ? draft[f.key] : String(draft[f.key]).trim();
      const same = f.type === 'money' && isMoney(before) && isMoney(after) ? Number(before) === Number(after) : before === after;
      if (!same) body[f.key] = toApiValue(f, draft[f.key]);
    });
    if (!Object.keys(body).length) { toast.info('No changes to save.'); return; }

    try {
      const { data, message } = await run(body);
      toast.success(message || `${group.title} saved`);
      onSaved(group.key, data);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast.error(err);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={error && !Object.keys(fieldErrors(error)).length ? error : null} />
      {group.fields.map((f) => {
        const common = { error: errors[f.key] };
        switch (f.type) {
          case 'bool':
            return <Checkbox key={f.key} {...common} label={f.label} checked={draft[f.key]} onChange={(e) => set(f.key, e.target.checked)} />;
          case 'markdown':
            return <MarkdownField key={f.key} {...common} field={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />;
          case 'textarea':
            return <Textarea key={f.key} {...common} label={f.label} rows={3} maxLength={f.max} required={f.required} value={draft[f.key]} onChange={(e) => set(f.key, e.target.value)} hint={f.hint} />;
          default:
            return (
              <Input
                key={f.key}
                {...common}
                label={f.label}
                type={f.type === 'email' ? 'email' : f.type === 'url' ? 'url' : f.type === 'number' ? 'number' : 'text'}
                inputMode={f.type === 'money' ? 'decimal' : undefined}
                min={f.type === 'number' ? f.min : undefined}
                max={f.type === 'number' ? f.max : undefined}
                step={f.type === 'number' ? 'any' : undefined}
                maxLength={f.type === 'number' ? undefined : f.max}
                required={f.required}
                value={draft[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                hint={f.hint}
              />
            );
        }
      })}
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : `Save ${group.title.toLowerCase()}`}</button></div>
    </form>
  );
}
