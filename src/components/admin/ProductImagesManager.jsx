import { useState } from 'react';
import { adminProductsApi } from '../../api/admin';
import { useToast } from '../../context/ToastContext';
import { MultiImagePicker } from '../common/ImagePicker';
import { ConfirmDialog } from '../common/Modal';
import { hasCode } from '../../utils/errors';
import { LIMITS } from '../../constants';

/**
 * Existing images use the dedicated endpoints:
 *   POST   /admin/products/:id/images            (multipart: images, altTexts[i])
 *   PATCH  /admin/products/:id/images/:imageId   ({ altText } or { sortOrder })
 *   DELETE /admin/products/:id/images/:imageId
 * Each call returns the product, which replaces local state via onChange.
 */
export default function ProductImagesManager({ product, onChange }) {
  const toast = useToast();
  const images = [...(product.images || [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const [altDrafts, setAltDrafts] = useState({});
  const [busy, setBusy] = useState(null);
  const [newFiles, setNewFiles] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const room = LIMITS.MAX_PRODUCT_IMAGES - images.length;

  const call = async (key, fn, success) => {
    setBusy(key);
    try {
      const { data, message } = await fn();
      if (data?.images) onChange(data);
      if (success) toast.success(message || success);
      return data;
    } catch (err) {
      toast.error(hasCode(err, 'PRODUCT_IMAGE_REQUIRED')
        ? 'An active product needs at least one image. Deactivate it first to remove the last image.'
        : err);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const saveAlt = (img) => call(`alt:${img.id}`, () => adminProductsApi.updateImage(product.id, img.id, { altText: (altDrafts[img.id] ?? img.altText ?? '').trim() }), 'Alt text saved')
    .then((ok) => { if (ok) setAltDrafts((d) => { const n = { ...d }; delete n[img.id]; return n; }); });

  /** Re-number every image whose position changed (lowest sortOrder = main image). */
  const move = async (from, to) => {
    const order = [...images];
    const [item] = order.splice(from, 1);
    order.splice(to, 0, item);
    setBusy('reorder');
    try {
      let latest = null;
      for (let i = 0; i < order.length; i += 1) {
        if (order[i].sortOrder !== i) {
          // Sequential on purpose: each response carries the updated product.
          const { data } = await adminProductsApi.updateImage(product.id, order[i].id, { sortOrder: i });
          latest = data;
        }
      }
      if (latest) onChange(latest);
    } catch (err) {
      toast.error(err);
      const { data } = await adminProductsApi.get(product.id).catch(() => ({ data: null }));
      if (data) onChange(data);
    } finally {
      setBusy(null);
    }
  };

  const upload = async () => {
    const form = new FormData();
    newFiles.forEach((item, i) => {
      form.append('images', item.file);
      if (item.altText.trim()) form.append(`altTexts[${i}]`, item.altText.trim());
    });
    const data = await call('upload', () => adminProductsApi.uploadImages(product.id, form), 'Images uploaded');
    if (data) setNewFiles([]);
  };

  return (
    <section className="admin-panel admin-panel-pad" aria-labelledby="images-title">
      <h2 id="images-title" className="panel-title">Images <span className="muted small">({images.length}/{LIMITS.MAX_PRODUCT_IMAGES})</span></h2>
      {!images.length && <p className="form-message info">No images yet. A product needs at least one image to be active.</p>}
      <ul className="image-list">
        {images.map((img, i) => (
          <li key={img.id} className="image-list-item">
            <img src={img.url} alt={img.altText || ''} className="image-list-thumb" />
            <div className="image-list-body">
              <span className="image-list-name">{i === 0 ? 'Main image' : `Image ${i + 1}`}</span>
              <div className="inline-form">
                <input
                  className="field-input"
                  maxLength={255}
                  aria-label={`Alt text for image ${i + 1}`}
                  placeholder="Alt text"
                  value={altDrafts[img.id] ?? img.altText ?? ''}
                  onChange={(e) => setAltDrafts((d) => ({ ...d, [img.id]: e.target.value }))}
                />
                {altDrafts[img.id] !== undefined && altDrafts[img.id] !== (img.altText ?? '') && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => saveAlt(img)} disabled={busy === `alt:${img.id}`}>Save</button>
                )}
              </div>
            </div>
            <div className="image-list-actions">
              <button type="button" className="icon-action" onClick={() => move(i, i - 1)} disabled={i === 0 || Boolean(busy)} aria-label={`Move image ${i + 1} up`}>↑</button>
              <button type="button" className="icon-action" onClick={() => move(i, i + 1)} disabled={i === images.length - 1 || Boolean(busy)} aria-label={`Move image ${i + 1} down`}>↓</button>
              <button type="button" className="remove-btn" onClick={() => setDeleting(img)} disabled={Boolean(busy)} aria-label={`Delete image ${i + 1}`}>×</button>
            </div>
          </li>
        ))}
      </ul>

      {room > 0 ? (
        <div className="upload-block">
          <MultiImagePicker label="Add images" items={newFiles} onChange={setNewFiles} max={room} />
          {newFiles.length > 0 && (
            <button type="button" className="btn btn-primary btn-sm" onClick={upload} disabled={busy === 'upload'}>
              {busy === 'upload' ? 'Uploading…' : `Upload ${newFiles.length} image${newFiles.length === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
      ) : <p className="muted small">Maximum of {LIMITS.MAX_PRODUCT_IMAGES} images reached.</p>}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this image?"
        message={images.length === 1 && product.isActive ? 'This is the only image of an active product. Deactivate the product first.' : 'The image will be permanently removed.'}
        confirmLabel="Delete image"
        danger
        busy={busy === 'delete'}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          await call('delete', () => adminProductsApi.deleteImage(product.id, deleting.id), 'Image deleted');
          // DELETE may return the product or null; reload to be sure.
          const { data } = await adminProductsApi.get(product.id).catch(() => ({ data: null }));
          if (data) onChange(data);
          setDeleting(null);
        }}
      />
    </section>
  );
}
