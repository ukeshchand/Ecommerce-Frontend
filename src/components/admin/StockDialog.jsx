import { useState } from 'react';
import { adminProductsApi } from '../../api/admin';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import Input from '../ui/Input';
import { InlineError } from '../common/Feedback';
import { fieldErrors, hasCode } from '../../utils/errors';

/**
 * PATCH /admin/products/:id/stock with exactly one of { quantity } (set) or
 * { adjustment } (+ restock / − remove). The server rejects negative results.
 */
export default function StockForm({ product, onSaved, onCancel }) {
  const toast = useToast();
  const [mode, setMode] = useState('adjust');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const { run, pending, error: apiError } = useAction((body) => adminProductsApi.updateStock(product.id, body));

  const current = product.stockQuantity;
  const n = Number(value);
  const valid = value !== '' && Number.isInteger(n);
  const preview = valid ? (mode === 'set' ? n : current + n) : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) { setError('Enter a whole number.'); return; }
    if (mode === 'set' && (n < 0 || n > 1000000)) { setError('Stock must be between 0 and 1,000,000.'); return; }
    if (mode === 'adjust' && (n === 0 || Math.abs(n) > 1000000)) { setError('Enter a non-zero adjustment up to ±1,000,000.'); return; }
    if (preview < 0) { setError(`Stock cannot go below 0 (currently ${current}).`); return; }
    setError('');
    try {
      const { data, message } = await run(mode === 'set' ? { quantity: n } : { adjustment: n });
      toast.success(message || `Stock updated to ${data.stockQuantity}`);
      onSaved(data);
    } catch (err) {
      if (hasCode(err, 'NEGATIVE_STOCK')) setError('That change would make stock negative.');
      else setError(Object.values(fieldErrors(err))[0] || '');
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <p>Current stock for <strong>{product.name}</strong>: <strong>{current}</strong></p>
      <InlineError error={apiError && !hasCode(apiError, 'NEGATIVE_STOCK', 'VALIDATION_ERROR') ? apiError : null} />
      <div className="segmented" role="radiogroup" aria-label="Stock update type">
        <button type="button" role="radio" aria-checked={mode === 'adjust'} className={mode === 'adjust' ? 'active' : ''} onClick={() => setMode('adjust')}>Adjust (+/−)</button>
        <button type="button" role="radio" aria-checked={mode === 'set'} className={mode === 'set' ? 'active' : ''} onClick={() => setMode('set')}>Set exact</button>
      </div>
      <Input
        label={mode === 'set' ? 'New stock quantity' : 'Adjustment (e.g. 10 to restock, -2 to remove)'}
        type="number"
        step={1}
        value={value}
        onChange={(e) => { setValue(e.target.value); setError(''); }}
        error={error}
        hint={preview !== null && preview >= 0 ? `Stock after update: ${preview}` : undefined}
      />
      <div className="form-actions modal-actions">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Update stock'}</button>
      </div>
    </form>
  );
}
