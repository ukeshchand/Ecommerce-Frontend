import { useState } from 'react';
import { adminCategoriesApi } from '../../api/admin';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useUrlFilters } from '../../hooks/useCommon';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader, DataPanel, FilterBar, FilterSelect, SearchInput, Toggle } from '../../components/admin/AdminUi';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { ActiveBadge, ErrorState, InlineError, Skeleton } from '../../components/common/Feedback';
import { SingleImagePicker } from '../../components/common/ImagePicker';
import Input, { Checkbox, Textarea } from '../../components/ui/Input';
import { fieldErrors, hasCode } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import { SLUG_RE, diffFields, runRules } from '../../utils/validation';

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];
const TEXT_FIELDS = ['name', 'slug', 'description', 'metaTitle', 'metaDescription'];

function toForm(c) {
  return {
    name: c?.name || '', slug: c?.slug || '', description: c?.description || '',
    sortOrder: String(c?.sortOrder ?? 0), isActive: c ? c.isActive : true,
    metaTitle: c?.metaTitle || '', metaDescription: c?.metaDescription || '',
  };
}

function validate(v) {
  return runRules({
    name: () => (!v.name.trim() ? 'Name is required.' : v.name.trim().length > 120 ? 'Max 120 characters.' : null),
    slug: () => (v.slug && (!SLUG_RE.test(v.slug) || v.slug.length > 180) ? 'Lower-case letters, numbers and dashes only (max 180).' : null),
    description: () => (v.description.length > 5000 ? 'Max 5000 characters.' : null),
    sortOrder: () => (!/^\d+$/.test(v.sortOrder) || Number(v.sortOrder) > 100000 ? 'Whole number from 0 to 100000.' : null),
    metaTitle: () => (v.metaTitle.length > 160 ? 'Max 160 characters.' : null),
    metaDescription: () => (v.metaDescription.length > 320 ? 'Max 320 characters.' : null),
  });
}

/** Builds the request body: FormData when uploading an image, JSON otherwise. Only changed fields on edit. */
function buildBody(values, original, file) {
  const clean = {
    ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, values[k].trim()])),
    sortOrder: Number(values.sortOrder),
    isActive: values.isActive,
  };
  let fields = clean;
  if (original) {
    fields = {
      ...diffFields(original, clean, TEXT_FIELDS),
      ...(clean.sortOrder !== original.sortOrder ? { sortOrder: clean.sortOrder } : {}),
      ...(clean.isActive !== original.isActive ? { isActive: clean.isActive } : {}),
    };
  } else if (!clean.slug) {
    delete fields.slug; // generated from the name
  }
  // Optional text: on create, omit empty fields; on edit, "" clears the value (the API saves it as null).
  if (!original) Object.keys(fields).forEach((k) => { if (fields[k] === '') delete fields[k]; });

  if (!file) return fields;
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, String(v ?? '')));
  form.append('image', file);
  return form;
}

function CategoryForm({ category, onSaved, onCancel }) {
  const toast = useToast();
  const [values, setValues] = useState(() => toForm(category));
  const [file, setFile] = useState(null);
  const [current, setCurrent] = useState(category);
  const [errors, setErrors] = useState({});
  const save = useAction((body) => (category ? adminCategoriesApi.update(category.id, body) : adminCategoriesApi.create(body)));
  const removeImage = useAction(() => adminCategoriesApi.removeImage(category.id));

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = buildBody(values, category, file);
    if (category && !(body instanceof FormData) && !Object.keys(body).length) { toast.info('No changes to save.'); return; }
    try {
      const { data, message } = await save.run(body);
      toast.success(message || (category ? 'Category updated' : 'Category created'));
      onSaved(data);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast.error(err);
    }
  };

  const onRemoveImage = async () => {
    try {
      const { data, message } = await removeImage.run();
      setCurrent(data);
      toast.success(message || 'Image removed');
      invalidateQueries(['admin', 'categories']);
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={save.error && !Object.keys(fieldErrors(save.error)).length ? save.error : null} />
      <div className="form-row">
        <Input label="Name" required maxLength={120} value={values.name} onChange={set('name')} error={errors.name} />
        <Input label="Slug" maxLength={180} value={values.slug} onChange={(e) => setValues((v) => ({ ...v, slug: e.target.value.toLowerCase() }))} error={errors.slug} hint={category ? undefined : 'Leave empty to generate from the name.'} />
      </div>
      <Textarea label="Description" rows={3} maxLength={5000} value={values.description} onChange={set('description')} error={errors.description} />
      <SingleImagePicker
        label="Category image"
        currentUrl={current?.imageUrl}
        file={file}
        onChange={setFile}
        onRemoveCurrent={category ? onRemoveImage : undefined}
        removing={removeImage.pending}
      />
      <div className="form-row">
        <Input label="Sort order" type="number" min={0} max={100000} value={values.sortOrder} onChange={set('sortOrder')} error={errors.sortOrder} hint="Lower numbers appear first." />
        <div className="field"><span className="field-label">Status</span><Checkbox label="Active (visible in the store)" checked={values.isActive} onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))} /></div>
      </div>
      <fieldset className="fieldset">
        <legend>SEO</legend>
        <Input label="Meta title" maxLength={160} value={values.metaTitle} onChange={set('metaTitle')} error={errors.metaTitle} hint={`${values.metaTitle.length}/160`} />
        <Textarea label="Meta description" rows={2} maxLength={320} value={values.metaDescription} onChange={set('metaDescription')} error={errors.metaDescription} hint={`${values.metaDescription.length}/320`} />
      </fieldset>
      <div className="form-actions modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={save.pending}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={save.pending}>{save.pending ? 'Saving…' : category ? 'Save changes' : 'Create category'}</button>
      </div>
    </form>
  );
}

/** Loads the latest copy (GET /admin/categories/:id) before editing. */
function EditCategory({ id, onSaved, onCancel }) {
  const { data, loading, error, refetch } = useApiQuery(['admin', 'categories', 'detail', id], (o) => adminCategoriesApi.get(id, o));
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (loading || !data) return <Skeleton height={300} />;
  return <CategoryForm category={data} onSaved={onSaved} onCancel={onCancel} />;
}

export default function AdminCategoriesPage() {
  const toast = useToast();
  const { filters, setFilters, page } = useUrlFilters();
  const query = { page, limit: 20, q: filters.q, status: filters.status };
  const { data, meta, loading, error, refetch } = useApiQuery(['admin', 'categories', 'list', query], (o) => adminCategoriesApi.list(query, o));
  const [editing, setEditing] = useState(null); // 'new' | id
  const [deleting, setDeleting] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const del = useAction((id) => adminCategoriesApi.remove(id));

  const afterChange = () => {
    invalidateQueries(['admin', 'categories']);
    invalidateQueries(['categories']);
  };

  const toggle = async (c, next) => {
    setTogglingId(c.id);
    try {
      await adminCategoriesApi.setStatus(c.id, next);
      toast.success(`${c.name} ${next ? 'activated' : 'deactivated'}`);
      afterChange();
    } catch (err) {
      toast.error(err);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Categories"
        description="Inactive categories and their products are hidden from the store."
        actions={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>New category</button>}
      />
      <FilterBar>
        <SearchInput value={filters.q} onChange={(q) => setFilters({ q })} placeholder="Search by name" />
        <FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ status })} options={STATUS_OPTIONS} />
      </FilterBar>

      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No categories found." refreshing={loading}>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th scope="col">Category</th><th scope="col">Products</th><th scope="col">Sort</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {data?.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="td-product">
                      {c.imageUrl ? <img src={c.imageUrl} alt="" className="td-thumb" /> : <span className="td-thumb" />}
                      <div><div className="td-strong">{c.name}</div><div className="muted small">/{c.slug}</div></div>
                    </div>
                  </td>
                  <td>{c.productCount ?? '—'}</td>
                  <td>{c.sortOrder}</td>
                  <td>
                    <div className="td-actions">
                      <Toggle checked={c.isActive} onChange={(next) => toggle(c, next)} disabled={togglingId === c.id} label={`${c.name} active`} />
                      <ActiveBadge active={c.isActive} />
                    </div>
                  </td>
                  <td className="muted small">{formatDate(c.updatedAt)}</td>
                  <td>
                    <div className="td-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(c.id)}>Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(c)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-panel-pad"><Pagination meta={meta} onPageChange={(p) => setFilters({ page: p })} disabled={loading} /></div>
      </DataPanel>

      <Modal open={Boolean(editing)} title={editing === 'new' ? 'New category' : 'Edit category'} onClose={() => setEditing(null)} size="lg">
        {editing === 'new' && <CategoryForm onSaved={() => { setEditing(null); afterChange(); }} onCancel={() => setEditing(null)} />}
        {editing && editing !== 'new' && <EditCategory id={editing} onSaved={() => { setEditing(null); afterChange(); }} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name}”?`}
        message={deleting?.productCount ? `This category still has ${deleting.productCount} product(s). Move or delete them first.` : 'The category will be removed from the store.'}
        confirmLabel="Delete"
        danger
        busy={del.pending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            const { message } = await del.run(deleting.id);
            toast.success(message || 'Category deleted');
            setDeleting(null);
            afterChange();
          } catch (err) {
            toast.error(hasCode(err, 'CATEGORY_NOT_EMPTY') ? 'This category still has products. Move or delete them first.' : err);
            setDeleting(null);
            if (err.status === 409) refetch();
          }
        }}
      />
    </div>
  );
}
