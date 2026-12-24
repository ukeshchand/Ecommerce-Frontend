import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalogApi } from '../api/storefront';
import { useApiQuery } from '../hooks/useApiQuery';
import { useSeo } from '../hooks/useCommon';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import ProductGrid from '../components/product/ProductGrid';
import { ErrorState, Price, Skeleton } from '../components/common/Feedback';
import { LIMITS } from '../constants';
import QuantitySelector from '../components/product/QuantitySelector';

function Gallery({ images, name }) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];
  if (!current) return <div className="product-detail-media"><div className="image-placeholder">No image</div></div>;
  return (
    <div className="gallery">
      <div className="product-detail-media">
        <img src={current.url} alt={current.altText || name} />
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbs" role="list" aria-label="Product images">
          {images.map((img, i) => (
            <button
              type="button"
              role="listitem"
              key={img.id}
              className={`gallery-thumb ${i === active ? 'active' : ''}`}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}: ${img.altText}`}
              aria-current={i === active}
            >
              <img src={img.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const { addItem, isPending } = useCart();
  const { store, currencySymbol } = useSettings();
  const { data: product, loading, error, refetch } = useApiQuery(['product', slug], (o) => catalogApi.product(slug, o));
  const [qtyState, setQtyState] = useState({ slug, qty: 1 });
  const qty = qtyState.slug === slug ? qtyState.qty : 1;

  useSeo({
    title: product?.metaTitle || product?.name,
    description: product?.metaDescription || product?.description?.slice(0, 160),
    siteName: store.name,
  });

  if (error) return <div className="page"><div className="container"><ErrorState error={error} onRetry={refetch} /></div></div>;
  if (loading || !product) {
    return (
      <div className="page"><div className="container product-detail">
        <Skeleton height={460} />
        <div className="form-stack"><Skeleton height={20} width="30%" /><Skeleton height={40} /><Skeleton height={28} width="40%" /><Skeleton height={120} /></div>
      </div></div>
    );
  }

  const maxQty = Math.min(LIMITS.MAX_CART_QUANTITY, product.stockQuantity || 0);
  const pending = isPending(product.id);

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span>
          <Link to="/products">Products</Link><span>/</span>
          {product.category && <><Link to={`/categories/${product.category.slug}`}>{product.category.name}</Link><span>/</span></>}
          <span>{product.name}</span>
        </nav>

        <div className="product-detail">
          <Gallery images={product.images || []} name={product.name} />

          <div className="product-detail-info">
            {product.category && <Link to={`/categories/${product.category.slug}`} className="pd-category">{product.category.name}</Link>}
            <h1>{product.name}</h1>
            <div className="pd-price">
              <Price price={product.price} regularPrice={product.regularPrice} salePrice={product.salePrice} symbol={currencySymbol} />
              {product.discountPercent > 0 && <span className="discount-badge">-{product.discountPercent}%</span>}
            </div>

            <div className="pd-meta">
              <div className="pd-meta-row"><span>SKU</span><span>{product.sku}</span></div>
              <div className="pd-meta-row">
                <span>Availability</span>
                <span className={product.inStock ? 'text-success' : 'text-danger'}>
                  {product.inStock ? `In stock (${product.stockQuantity} available)` : 'Out of stock'}
                </span>
              </div>
            </div>

            <div className="pd-purchase">
              {product.inStock ? (
                <>
                  <div className="qty-row">
                    <QuantitySelector value={qty} max={maxQty} onChange={(n) => setQtyState({ slug, qty: n })} disabled={pending} />
                    <span className="qty-unit">Max {maxQty} per order</span>
                  </div>
                  <div className="pd-actions">
                    <button type="button" className="btn btn-primary btn-lg" disabled={pending} onClick={async () => { if (await addItem(product, qty)) setQtyState({ slug, qty: 1 }); }}>
                      {pending ? 'Adding…' : 'Add to cart'}
                    </button>
                    <Link to="/cart" className="btn btn-ghost btn-lg">View cart</Link>
                  </div>
                </>
              ) : (
                <button type="button" className="btn btn-primary btn-lg" disabled>Out of stock</button>
              )}
              <p className="pd-note">Pay with Cash on Delivery. Shipping and any tax are calculated in your cart.</p>
            </div>

            {product.description && (
              <section className="pd-description" aria-labelledby="pd-desc-title">
                <h2 id="pd-desc-title">Description</h2>
                <p className="pd-desc pre-line">{product.description}</p>
              </section>
            )}
          </div>
        </div>

        {product.related?.length > 0 && (
          <section className="section related-section" aria-labelledby="related-title">
            <h2 id="related-title" style={{ marginBottom: 24 }}>Related products</h2>
            <ProductGrid products={product.related} />
          </section>
        )}
      </div>
    </div>
  );
}
