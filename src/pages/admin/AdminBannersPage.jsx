import { useState } from 'react';
import { adminBannersApi } from '../../api/admin';
import { catalogApi } from '../../api/storefront';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader, DataPanel } from '../../components/admin/AdminUi';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import { ActiveBadge, ErrorState, InlineError, Skeleton } from '../../components/common/Feedback';
import { SingleImagePicker } from '../../components/common/ImagePicker';
import Input, { Checkbox } from '../../components/ui/Input';
import { fieldErrors } from '../../utils/errors';
import { diffFields, isValidLink, runRules } from '../../utils/validation';

const TEXT_FIELDS = ['title', 'subtitle', 'linkUrl', 'buttonText'];

function toForm(b) {
  return {
    title: b?.title || '', subtitle: b?.subtitle || '', linkUrl: b?.linkUrl || '', buttonText: b?.buttonText || '',
    sortOrder: String(b?.sortOrder ?? 0), isActive: b ? b.isActive : true,
  };
}

function BannerForm({ banner, onSaved, onCancel }) {
  const toast = useToast();
  const [values, setValues] = useState(() => toForm(banner));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const save = useAction((body) => (banner ? adminBannersApi.update(banner.id, body) : adminBannersApi.create(body)));
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      image: () => (!banner && !file ? 'An image is required.' : null),
      title: () => (!values.title.trim() ? 'Title is required.' : values.title.length > 160 ? 'Max 160 characters.' : null),
      subtitle: () => (values.subtitle.length > 255 ? 'Max 255 characters.' : null),
      linkUrl: () => (values.linkUrl.length > 500 ? 'Max 500 characters.'
        : !isValidLink(values.linkUrl) ? 'Use a site path like /products?featured=true or a full https:// URL.' : null),
      buttonText: () => (values.buttonText.length > 50 ? 'Max 50 characters.' : null),
      sortOrder: () => (!/^\d+$/.test(values.sortOrder) || Number(values.sortOrder) > 1000 ? 'Whole number from 0 to 1000.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;

    const clean = { ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, values[k].trim()])), sortOrder: Number(values.sortOrder), isActive: values.isActive };
    let fields = clean;
    if (banner) {
      fields = {
        ...diffFields(banner, clean, TEXT_FIELDS),
        ...(clean.sortOrder !== banner.sortOrder ? { sortOrder: clean.sortOrder } : {}),
        ...(clean.isActive !== banner.isActive ? { isActive: clean.isActive } : {}),
      };
      if (!file && !Object.keys(fields).length) { toast.info('No changes to save.'); return; }
    } else {
      Object.keys(fields).forEach((k) => { if (fields[k] === '') delete fields[k]; });
    }

    let body = fields;
    if (file) {
      body = new FormData();
      Object.entries(fields).forEach(([k, v]) => body.append(k, String(v ?? '')));
      body.append('image', file);
    }

    try {
      const { data, message } = await save.run(body);
      toast.success(message || (banner ? 'Banner updated' : 'Banner created'));
      onSaved(data);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast.error(err);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={save.error && !Object.keys(fieldErrors(save.error)).length ? save.error : null} />
      <SingleImagePicker label="Banner image" required={!banner} currentUrl={banner?.imageUrl} file={file} onChange={setFile} error={errors.image} />
      <Input label="Title" required maxLength={160} value={values.title} onChange={set('title')} error={errors.title} />
      <Input label="Subtitle" maxLength={255} value={values.subtitle} onChange={set('subtitle')} error={errors.subtitle} />
      <div className="form-row">
        <Input label="Link" maxLength={500} value={values.linkUrl} onChange={set('linkUrl')} error={errors.linkUrl} hint="/products?featured=true or https://example.com" />
        <Input label="Button text" maxLength={50} value={values.buttonText} onChange={set('buttonText')} error={errors.buttonText} hint="e.g. Shop now" />
      </div>
      <div className="form-row">
        <Input label="Sort order" type="number" min={0} max={1000} value={values.sortOrder} onChange={set('sortOrder')} error={errors.sortOrder} hint="Lower numbers show first." />
        <div className="field"><span className="field-label">Status</span><Checkbox label="Active (shown on the homepage)" checked={values.isActive} onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))} /></div>
      </div>
      <div className="form-actions modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={save.pending}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={save.pending}>{save.pending ? 'Saving…' : banner ? 'Save changes' : 'Create banner'}</button>
      </div>
    </form>
  );
}

/** Loads the latest copy (GET /admin/banners/:id) before editing. */
function EditBanner({ id, onSaved, onCancel }) {
  const { data, loading, error, refetch } = useApiQuery(['admin', 'banners', 'detail', id], (o) => adminBannersApi.get(id, o));
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (loading || !data) return <Skeleton height={320} />;
  return <BannerForm banner={data} onSaved={onSaved} onCancel={onCancel} />;
}

export default function AdminBannersPage() {
  const toast = useToast();
  const { data, loading, error, refetch } = useApiQuery(['admin', 'banners', 'list'], (o) => adminBannersApi.list(o));
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction((id) => adminBannersApi.remove(id));
  const banners = [...(data || [])].sort((a, b) => a.sortOrder - b.sortOrder);
  // Public endpoint, sent without any token: shows exactly what shoppers see.
  const live = useApiQuery(['banners', 'public'], (o) => catalogApi.banners(o));

  const afterChange = () => {
    setEditing(null);
    invalidateQueries(['admin', 'banners']);
    invalidateQueries(['home']);
    invalidateQueries(['banners']);
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        eyebrow="Marketing"
        title="Banners"
        description="Active banners appear in the homepage carousel, ordered by sort order."
        actions={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>New banner</button>}
      />
      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!banners.length} empty="No banners yet." refreshing={loading}>
        <ul className="banner-admin-list">
          {banners.map((b) => (
            <li key={b.id} className="banner-admin-item">
              <img src={b.imageUrl} alt="" className="banner-admin-thumb" />
              <div className="banner-admin-body">
                <div className="td-actions"><strong>{b.title}</strong><ActiveBadge active={b.isActive} /></div>
                {b.subtitle && <p className="muted">{b.subtitle}</p>}
                <p className="muted small">
                  Sort {b.sortOrder}
                  {b.linkUrl && <> · Link: <code>{b.linkUrl}</code>{b.buttonText ? ` (“${b.buttonText}”)` : ''}</>}
                </p>
              </div>
              <div className="td-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(b.id)}>Edit</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(b)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </DataPanel>

      <section className="admin-panel live-banners" aria-labelledby="live-banners-title">
        <div className="admin-panel-header">
          <h2 id="live-banners-title">Live on storefront</h2>
          <p className="muted small">The carousel order shoppers see right now.</p>
        </div>
        <div className="admin-panel-pad">
        {live.error ? (
          <ErrorState error={live.error} onRetry={live.refetch} />
        ) : live.loading && !live.data ? (
          <Skeleton height={48} />
        ) : live.data?.length ? (
          <ol className="live-banner-list">
            {live.data.map((b) => (
              <li key={b.id}>
                <img src={b.imageUrl} alt="" />
                <span>{b.title}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No active banners. The homepage shows the default hero instead.</p>
        )}
        </div>
      </section>

      <Modal open={Boolean(editing)} title={editing === 'new' ? 'New banner' : 'Edit banner'} onClose={() => setEditing(null)} size="lg">
        {editing === 'new' && <BannerForm onSaved={afterChange} onCancel={() => setEditing(null)} />}
        {editing && editing !== 'new' && <EditBanner id={editing} onSaved={afterChange} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title}”?`}
        message="The banner and its image are permanently deleted."
        confirmLabel="Delete banner"
        danger
        busy={del.pending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            const { message } = await del.run(deleting.id);
            toast.success(message || 'Banner deleted');
            setDeleting(null);
            afterChange();
          } catch (err) {
            toast.error(err);
            setDeleting(null);
          }
        }}
      />
    </div>
  );
}
