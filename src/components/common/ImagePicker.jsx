import { useId, useMemo, useState } from 'react';
import { useObjectUrls } from '../../hooks/useObjectUrls';
import { IMAGE_ACCEPT } from '../../constants';
import { imageFileError } from '../../utils/validation';

/**
 * Single-image picker with preview and client-side type/size checks
 * (JPEG, PNG, WebP; 5 MB). The server still validates and re-encodes.
 */
export function SingleImagePicker({ label = 'Image', currentUrl, file, onChange, onRemoveCurrent, removing = false, required = false, error }) {
  const id = useId();
  const [localError, setLocalError] = useState('');
  const files = useMemo(() => (file ? [file] : []), [file]);
  const [previewUrl] = useObjectUrls(files);
  const shown = previewUrl || currentUrl;

  const pick = (e) => {
    const next = e.target.files?.[0];
    e.target.value = '';
    if (!next) return;
    const err = imageFileError(next);
    setLocalError(err || '');
    if (!err) onChange(next);
  };

  return (
    <div className="field">
      <span className="field-label" id={`${id}-label`}>{label}{required ? ' *' : ''}</span>
      <div className="image-picker">
        {shown ? <img src={shown} alt="" className="image-picker-preview" /> : <div className="image-picker-empty">No image</div>}
        <div className="image-picker-actions">
          <label className="btn btn-ghost btn-sm" htmlFor={id}>{shown ? 'Replace image' : 'Choose image'}</label>
          <input id={id} type="file" accept={IMAGE_ACCEPT} onChange={pick} className="visually-hidden" aria-labelledby={`${id}-label`} />
          {file && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(null)}>Undo</button>}
          {!file && currentUrl && onRemoveCurrent && (
            <button type="button" className="btn btn-danger btn-sm" onClick={onRemoveCurrent} disabled={removing}>
              {removing ? 'Removing…' : 'Remove image'}
            </button>
          )}
          <span className="field-hint">JPEG, PNG or WebP, up to 5 MB.</span>
        </div>
      </div>
      {(localError || error) && <span className="field-error" role="alert">{localError || error}</span>}
    </div>
  );
}

/** Multi-file picker with previews and per-image alt text, capped at `max` files. */
export function MultiImagePicker({ items, onChange, max, label = 'Images', error }) {
  const id = useId();
  const [localError, setLocalError] = useState('');
  const files = useMemo(() => items.map((i) => i.file), [items]);
  const urls = useObjectUrls(files);

  const pick = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    const errors = [];
    const valid = picked.filter((f) => {
      const err = imageFileError(f);
      if (err) errors.push(err);
      return !err;
    });
    const room = Math.max(0, max - items.length);
    if (valid.length > room) errors.push(`Only ${room} more image${room === 1 ? '' : 's'} can be added (maximum ${max}).`);
    setLocalError(errors.join(' '));
    if (valid.length && room) onChange([...items, ...valid.slice(0, room).map((file) => ({ file, altText: '' }))]);
  };

  return (
    <div className="field">
      <span className="field-label" id={`${id}-label`}>{label}</span>
      {items.length > 0 && (
        <ul className="image-list">
          {items.map((item, idx) => (
            <li key={`${item.file.name}-${item.file.lastModified}-${idx}`} className="image-list-item">
              <img src={urls[idx]} alt="" className="image-list-thumb" />
              <div className="image-list-body">
                <span className="image-list-name">{idx === 0 ? 'Main image · ' : ''}{item.file.name}</span>
                <input
                  className="field-input"
                  placeholder="Alt text (describe the image)"
                  maxLength={255}
                  value={item.altText}
                  aria-label={`Alt text for ${item.file.name}`}
                  onChange={(e) => onChange(items.map((it, j) => (j === idx ? { ...it, altText: e.target.value } : it)))}
                />
              </div>
              <button type="button" className="remove-btn" aria-label={`Remove ${item.file.name}`} onClick={() => onChange(items.filter((_, j) => j !== idx))}>×</button>
            </li>
          ))}
        </ul>
      )}
      {items.length < max && (
        <div>
          <label className="btn btn-ghost btn-sm" htmlFor={id}>Add images</label>
          <input id={id} type="file" multiple accept={IMAGE_ACCEPT} onChange={pick} className="visually-hidden" aria-labelledby={`${id}-label`} />
          <span className="field-hint" style={{ marginLeft: 10 }}>{items.length}/{max} · JPEG, PNG or WebP, up to 5 MB each.</span>
        </div>
      )}
      {(localError || error) && <span className="field-error" role="alert">{localError || error}</span>}
    </div>
  );
}
