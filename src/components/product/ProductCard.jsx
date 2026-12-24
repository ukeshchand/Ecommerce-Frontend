import { memo } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { Price } from '../common/Feedback';

function ProductCard({ product }) {
  const { addItem, isPending } = useCart();
  const { currencySymbol } = useSettings();
  const href = `/products/${product.slug}`;
  const pending = isPending(product.id);

  return (
    <article className="product-card">
      <Link to={href} className="product-card-image-wrap" tabIndex={-1} aria-hidden="true">
        {product.image?.url
          ? <img src={product.image.url} alt={product.image.altText || product.name} className="product-card-image" loading="lazy" />
          : <div className="image-placeholder">No image</div>}
        {product.discountPercent > 0 && <span className="product-badge badge-sale">-{product.discountPercent}%</span>}
        {!product.inStock && <span className="product-badge badge-muted badge-right">Out of stock</span>}
      </Link>
      <div className="product-card-body">
        {product.category && <p className="product-card-category">{product.category.name}</p>}
        <h3 className="product-card-heading"><Link to={href} className="product-card-title">{product.name}</Link></h3>
        <div className="product-card-meta">
          <Price price={product.price} regularPrice={product.regularPrice} salePrice={product.salePrice} symbol={currencySymbol} className="product-card-price" />
          <span className={`stock-pill ${product.inStock ? 'in' : 'out'}`}>{product.inStock ? 'In stock' : 'Out of stock'}</span>
        </div>
        <div className="product-card-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => addItem(product, 1)}
            disabled={!product.inStock || pending}
            aria-label={`Add ${product.name} to cart`}
          >
            {!product.inStock ? 'Unavailable' : pending ? 'Adding…' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(ProductCard);
