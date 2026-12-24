import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminProductsApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { invalidateProducts, useAdminCategoryOptions } from '../../hooks/useAdminData';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader, Toggle } from '../../components/admin/AdminUi';
import ProductImagesManager from '../../components/admin/ProductImagesManager';
import StockForm from '../../components/admin/StockDialog';
import { MultiImagePicker } from '../../components/common/ImagePicker';
import { ErrorState, InlineError, Price, Skeleton } from '../../components/common/Feedback';
import Input, { Checkbox, Select, Textarea } from '../../components/ui/Input';
import { fieldErrors, hasCode } from '../../utils/errors';
import { formatDate, toPaisa } from '../../utils/format';
import { SKU_RE, SLUG_RE, diffFields, isMoney, runRules } from '../../utils/validation';
import { LIMITS } from '../../constants';

/** Fields accepted by PATCH /admin/products/:id (never stockQuantity, images, isActive or isFeatured: they have dedicated endpoints). */
const DETAIL_FIELDS = ['name', 'slug', 'sku', 'categoryId', 'description', 'regularPrice', 'salePrice', 'metaTitle', 'metaDescription'];

function toForm(p) {
  return {
    name: p?.name || '', slug: p?.slug || '', sku: p?.sku || '', categoryId: p?.categoryId || '',
    description: p?.description || '', regularPrice: p?.regularPrice || '', salePrice: p?.salePrice || '',
    metaTitle: p?.metaTitle || '', metaDescription: p?.metaDescription || '',
    stockQuantity: '0', isFeatured: false, isActive: false,
  };
}

function validate(v, isNew) {
  return runRules({
    name: () => (!v.name.trim() ? 'Name is required.' : v.name.trim().length > 200 ? 'Max 200 characters.' : null),
    slug: () => (v.slug && (!SLUG_RE.test(v.slug) || v.slug.length > 180) ? 'Lower-case letters, numbers and dashes only.' : null),
    sku: () => (!SKU_RE.test(v.sku.trim()) ? 'SKU: 1–64 letters, numbers, - _ or .' : null),
    categoryId: () => (!v.categoryId ? 'Choose a category.' : null),
    description: () => (!v.description.trim() ? 'Description is required.' : v.description.length > 20000 ? 'Max 20000 characters.' : null),
    regularPrice: () => (!isMoney(v.regularPrice) ? 'Enter a price like 2500 or 1999.99.' : null),
    salePrice: () => {
      if (!v.salePrice) return null;
      if (!isMoney(v.salePrice)) return 'Enter a price like 1999.99, or leave empty.';
      if (isMoney(v.regularPrice) && toPaisa(v.salePrice) >= toPaisa(v.regularPrice)) return 'Sale price must be lower than the regular price.';
      return null;
    },
    stockQuantity: () => (isNew && (!/^\d+$/.test(v.stockQuantity) || Number(v.stockQuantity) > 1000000) ? 'Whole number from 0 to 1,000,000.' : null),
    metaTitle: () => (v.metaTitle.length > 160 ? 'Max 160 characters.' : null),
    metaDescription: () => (v.metaDescription.length > 320 ? 'Max 320 characters.' : null),
  });
}

function DetailFields({ values, setValues, errors, categories, isNew, disabled }) {
  const set = (key, transform = (x) => x) => (e) => setValues((v) => ({ ...v, [key]: transform(e.target.value) }));
  return (
    <>
      <div className="form-row">
        <Input label="Name" required maxLength={200} value={values.name} onChange={set('name')} error={errors.name} disabled={disabled} />
        <Input label="SKU" required maxLength={64} value={values.sku} onChange={set('sku', (s) => s.toUpperCase())} error={errors.sku} hint="Unique. Saved in upper case." disabled={disabled} />
      </div>
      <div className="form-row">
        <Select label="Category" required value={values.categoryId} onChange={set('categoryId')} error={errors.categoryId} disabled={disabled}>
          <option value="">Choose a category</option>
          {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive ? '' : ' (inactive)'}</option>)}
        </Select>
        <Input label="Slug" maxLength={180} value={values.slug} onChange={set('slug', (s) => s.toLowerCase())} error={errors.slug} hint={isNew ? 'Leave empty to generate from the name.' : undefined} disabled={disabled} />
      </div>
      <Textarea label="Description" required rows={6} maxLength={20000} value={values.description} onChange={set('description')} error={errors.description} disabled={disabled} />
      <div className="form-row">
        <Input label="Regular price (Rs.)" required inputMode="decimal" value={values.regularPrice} onChange={set('regularPrice')} error={errors.regularPrice} disabled={disabled} />
        <Input label="Sale price (Rs.)" inputMode="decimal" value={values.salePrice} onChange={set('salePrice')} error={errors.salePrice} hint="Optional. Must be lower than the regular price." disabled={disabled} />
      </div>
      <fieldset className="fieldset">
        <legend>SEO</legend>
        <Input label="Meta title" maxLength={160} value={values.metaTitle} onChange={set('metaTitle')} error={errors.metaTitle} hint={`${values.metaTitle.length}/160`} disabled={disabled} />
        <Textarea label="Meta description" rows={2} maxLength={320} value={values.metaDescription} onChange={set('metaDescription')} error={errors.metaDescription} hint={`${values.metaDescription.length}/320`} disabled={disabled} />
      </fieldset>
    </>
  );
}

function CreateProduct() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: categories } = useAdminCategoryOptions();
  const [values, setValues] = useState(() => toForm(null));
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction(adminProductsApi.create);
  const canActivate = images.length > 0;

  const submit = async (e) => {
    e.preventDefault();
    const next = validate(values, true);
    if (values.isActive && !canActivate) next.isActive = 'Add at least one image to make the product active.';
    setErrors(next);
    if (Object.keys(next).length) { toast.error('Please fix the highlighted fields.'); return; }

    const fields = {
      name: values.name.trim(),
      slug: values.slug.trim() || undefined,
      sku: values.sku.trim(),
      categoryId: values.categoryId,
      description: values.description.trim(),
      regularPrice: values.regularPrice.trim(),
      salePrice: values.salePrice.trim() || undefined,
      stockQuantity: Number(values.stockQuantity),
      isFeatured: values.isFeatured,
      isActive: values.isActive && canActivate,
      metaTitle: values.metaTitle.trim() || undefined,
      metaDescription: values.metaDescription.trim() || undefined,
    };

    let body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
    if (images.length) {
      const form = new FormData();
      Object.entries(body).forEach(([k, v]) => form.append(k, String(v)));
      images.forEach((img, i) => {
        form.append('images', img.file);
        if (img.altText.trim()) form.append(`imageAltTexts[${i}]`, img.altText.trim());
      });
      body = form;
    }

    try {
      const { data, message } = await run(body);
      toast.success(message || 'Product created');
      invalidateProducts();
      navigate(`/admin/products/${data.id}`, { replace: true });
    } catch (err) {
      const fe = fieldErrors(err);
      if (hasCode(err, 'PRODUCT_IMAGE_REQUIRED')) fe.isActive = 'An active product needs at least one image.';
      setErrors(fe);
      if (!Object.keys(fe).length) toast.error(err);
    }
  };

  return (
    <form className="admin-form-layout" onSubmit={submit} noValidate>
      <section className="admin-panel admin-panel-pad form-stack">
        <InlineError error={error && !Object.keys(fieldErrors(error)).length && !hasCode(error, 'PRODUCT_IMAGE_REQUIRED') ? error : null} />
        <DetailFields values={values} setValues={setValues} errors={errors} categories={categories} isNew disabled={pending} />
      </section>
      <div className="form-stack">
        <section className="admin-panel admin-panel-pad form-stack">
          <h2 className="panel-title">Images</h2>
          <MultiImagePicker items={images} onChange={(next) => { setImages(next); if (!next.length) setValues((v) => ({ ...v, isActive: false })); }} max={LIMITS.MAX_PRODUCT_IMAGES} label="Product images (first is the main image)" />
        </section>
        <section className="admin-panel admin-panel-pad form-stack">
          <h2 className="panel-title">Inventory and visibility</h2>
          <Input label="Stock quantity" type="number" min={0} max={1000000} required value={values.stockQuantity} onChange={(e) => setValues((v) => ({ ...v, stockQuantity: e.target.value }))} error={errors.stockQuantity} />
          <Checkbox label="Active (visible in the store)" checked={values.isActive} disabled={!canActivate} onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))} error={errors.isActive} />
          {!canActivate && <p className="field-hint">Add an image to enable “Active”.</p>}
          <Checkbox label="Featured on the homepage" checked={values.isFeatured} onChange={(e) => setValues((v) => ({ ...v, isFeatured: e.target.checked }))} />
          <button type="submit" className="btn btn-primary btn-block" disabled={pending}>{pending ? 'Creating…' : 'Create product'}</button>
        </section>
      </div>
    </form>
  );
}

function EditDetails({ product, categories, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState(() => toForm(product));
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction((body) => adminProductsApi.update(product.id, body));

  const submit = async (e) => {
    e.preventDefault();
    const next = validate(values, false);
    setErrors(next);
    if (Object.keys(next).length) return;
    const clean = Object.fromEntries(DETAIL_FIELDS.map((k) => [k, values[k].trim()]));
    const changes = diffFields(product, clean, DETAIL_FIELDS);
    if ('salePrice' in changes && !changes.salePrice) changes.salePrice = null; // clear the sale
    if ('slug' in changes && !changes.slug) delete changes.slug;
    if (!Object.keys(changes).length) { toast.info('No changes to save.'); return; }
    try {
      const { data, message } = await run(changes);
      toast.success(message || 'Product updated');
      onSaved(data);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast.error(err);
    }
  };

  return (
    <form className="admin-panel admin-panel-pad form-stack" onSubmit={submit} noValidate>
      <h2 className="panel-title">Details</h2>
      <InlineError error={error && !Object.keys(fieldErrors(error)).length ? error : null} />
      <DetailFields values={values} setValues={setValues} errors={errors} categories={categories} disabled={pending} />
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save details'}</button></div>
    </form>
  );
}

function EditProduct({ id }) {
  const toast = useToast();
  const { data: categories } = useAdminCategoryOptions();
  const { data: product, loading, error, refetch, setData } = useApiQuery(['admin', 'products', 'detail', id], (o) => adminProductsApi.get(id, o));
  const [busy, setBusy] = useState(null);
  const [detailsVersion, setDetailsVersion] = useState(0);

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (loading || !product) return <Skeleton height={400} />;

  const update = (p) => { setData(p); invalidateProducts(); };

  const flip = async (kind, next) => {
    setBusy(kind);
    try {
      const { data } = kind === 'status' ? await adminProductsApi.setStatus(id, next) : await adminProductsApi.setFeatured(id, next);
      update(data);
      toast.success(kind === 'status' ? (next ? 'Product activated' : 'Product deactivated') : (next ? 'Marked as featured' : 'Removed from featured'));
    } catch (err) {
      toast.error(hasCode(err, 'PRODUCT_IMAGE_REQUIRED') ? 'Add at least one image before activating.' : err);
    } finally {
      setBusy(null);
    }
  };

  const hasImages = product.images?.length > 0;

  return (
    <>
      <div className="product-summary-bar">
        <Price price={product.price} regularPrice={product.regularPrice} salePrice={product.salePrice} />
        {product.discountPercent > 0 && <span className="discount-badge">-{product.discountPercent}%</span>}
        <span className="muted small">Created {formatDate(product.createdAt)} · Updated {formatDate(product.updatedAt)}</span>
        {product.isActive && product.category?.isActive && <a href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer" className="link-btn">View in store ↗</a>}
      </div>
      <div className="admin-form-layout">
        <div className="form-stack">
          <EditDetails key={detailsVersion} product={product} categories={categories} onSaved={(p) => { update(p); setDetailsVersion((v) => v + 1); }} />
          <ProductImagesManager product={product} onChange={update} />
        </div>
        <div className="form-stack">
          <section className="admin-panel admin-panel-pad form-stack">
            <h2 className="panel-title">Visibility</h2>
            <div className="toggle-row">
              <span>Active<span className="field-hint block">{hasImages ? 'Visible in the store' : 'Needs at least one image'}</span></span>
              <Toggle checked={product.isActive} onChange={(v) => flip('status', v)} disabled={busy === 'status' || (!hasImages && !product.isActive)} label="Active" />
            </div>
            <div className="toggle-row">
              <span>Featured<span className="field-hint block">Shown on the homepage</span></span>
              <Toggle checked={product.isFeatured} onChange={(v) => flip('featured', v)} disabled={busy === 'featured'} label="Featured" />
            </div>
            {product.category && !product.category.isActive && <p className="form-message info">The category “{product.category.name}” is inactive, so this product is hidden from the store.</p>}
          </section>
          <section className="admin-panel admin-panel-pad">
            <h2 className="panel-title">Stock</h2>
            <StockForm key={product.stockQuantity} product={product} onSaved={update} />
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isNew = !id;
  return (
    <div className="admin-page">
      <Link to="/admin/products" className="muted">← Products</Link>
      <AdminPageHeader eyebrow="Catalog" title={isNew ? 'New product' : 'Edit product'} />
      {isNew ? <CreateProduct /> : <EditProduct key={id} id={id} />}
    </div>
  );
}
