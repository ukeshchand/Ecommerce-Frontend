import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useCommon';
import EmptyState from '../components/common/EmptyState';
import Loader from '../components/common/Loader';
import { ConfirmDialog } from '../components/common/Modal';
import QuantitySelector from '../components/product/QuantitySelector';
import { formatMoney, toPaisa } from '../utils/format';
import { LIMITS } from '../constants';

const ISSUE_TEXT = {
  UNAVAILABLE: 'This product is no longer available. Please remove it.',
  OUT_OF_STOCK: 'Out of stock. Please remove it to continue.',
  INSUFFICIENT_STOCK: 'Not enough stock for this quantity.',
};

function CartLine({ item, symbol }) {
  const { updateQuantity, removeItem, isPending } = useCart();
  const pending = isPending(item.productId);
  const max = Math.max(1, Math.min(LIMITS.MAX_CART_QUANTITY, item.availableQuantity ?? LIMITS.MAX_CART_QUANTITY));
  const onSale = item.regularPrice && item.unitPrice && toPaisa(item.regularPrice) > toPaisa(item.unitPrice);

  return (
    <li className={`cart-item ${item.issue ? 'cart-item-issue' : ''}`}>
      {item.image?.url
        ? <img src={item.image.url} alt={item.image.altText || item.name} className="cart-item-image" />
        : <div className="cart-item-image image-placeholder">No image</div>}
      <div className="cart-item-info">
        <h3>{item.slug ? <Link to={`/products/${item.slug}`}>{item.name}</Link> : item.name}</h3>
        {item.sku && <p>SKU {item.sku}</p>}
        <p>
          {formatMoney(item.unitPrice, symbol)} each
          {onSale && <s className="price-regular"> {formatMoney(item.regularPrice, symbol)}</s>}
        </p>
        {item.issue && (
          <p className="line-issue" role="alert">
            {ISSUE_TEXT[item.issue] || 'There is a problem with this item.'}
            {item.issue === 'INSUFFICIENT_STOCK' && item.availableQuantity > 0 && (
              <> Only {item.availableQuantity} available. <button type="button" className="link-btn" onClick={() => updateQuantity(item.productId, item.availableQuantity)} disabled={pending}>Set to {item.availableQuantity}</button></>
            )}
          </p>
        )}
      </div>
      {item.issue === 'UNAVAILABLE' || item.issue === 'OUT_OF_STOCK' ? <span /> : (
        <QuantitySelector
          value={item.quantity}
          max={Math.max(max, item.quantity)}
          disabled={pending}
          label={`Quantity of ${item.name}`}
          onChange={(n) => { if (n !== item.quantity) updateQuantity(item.productId, n); }}
        />
      )}
      <div className="cart-item-total">{item.lineTotal ? formatMoney(item.lineTotal, symbol) : '—'}</div>
      <button type="button" className="remove-btn" onClick={() => removeItem(item.productId)} disabled={pending} aria-label={`Remove ${item.name}`}>×</button>
    </li>
  );
}

function FreeShippingProgress({ remaining, threshold, symbol }) {
  if (!remaining || !threshold) return null;
  const t = toPaisa(threshold);
  const r = toPaisa(remaining);
  const pct = t ? Math.max(0, Math.min(100, Math.round(((t - r) / t) * 100))) : 0;
  return (
    <div className="free-shipping">
      <p>Add <strong>{formatMoney(remaining, symbol)}</strong> more for free shipping.</p>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress to free shipping">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function CartPage() {
  const cart = useCart();
  const { settings, currencySymbol, store } = useSettings();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  useSeo({ title: 'Your cart', siteName: store.name });

  if (!cart.ready) return <div className="page"><Loader message="Loading your cart…" /></div>;

  if (!cart.items.length) {
    return (
      <div className="page"><div className="container">
        <EmptyState title="Your cart is empty" message="Browse our products and add something you like." actionLabel="Start shopping" actionTo="/products" />
      </div></div>
    );
  }

  const { totals } = cart;
  const hasIssues = cart.items.some((i) => i.issue);

  const goCheckout = () => {
    if (cart.isGuest) navigate('/login', { state: { from: '/checkout' } });
    else navigate('/checkout');
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div><p className="eyebrow">Cart</p><h1>Your cart</h1></div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(true)}>Clear cart</button>
        </div>

        <div className="cart-layout">
          <div>
            {hasIssues && <p className="form-message error" role="alert">Some items need your attention before you can check out.</p>}
            <ul className="cart-items" aria-label="Cart items">
              {cart.items.map((item) => <CartLine key={item.productId} item={item} symbol={currencySymbol} />)}
            </ul>
            <Link to="/products" className="link-arrow">← Continue shopping</Link>
          </div>

          <aside className="cart-summary" aria-label="Order summary">
            <h2>Summary</h2>
            {cart.isGuest ? (
              <>
                <div className="summary-row"><span>Items</span><strong>{cart.count}</strong></div>
                <div className="summary-row"><span>Estimated subtotal</span><strong>{formatMoney(cart.estimatedSubtotal, currencySymbol)}</strong></div>
                <p className="cart-note">
                  Prices, shipping{settings.tax?.enabled ? ` and ${settings.tax.label}` : ''} are confirmed by the store after you log in.
                </p>
                <button type="button" className="btn btn-primary btn-block" onClick={goCheckout}>Log in to check out</button>
              </>
            ) : (
              <>
                <FreeShippingProgress remaining={totals?.freeShippingRemaining} threshold={settings.shipping?.freeShippingThreshold} symbol={currencySymbol} />
                <div className="summary-row"><span>Items</span><strong>{totals?.itemCount ?? 0}</strong></div>
                <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(totals?.subtotal, currencySymbol)}</strong></div>
                <div className="summary-row"><span>Shipping</span><strong>{toPaisa(totals?.shippingCharge) === 0 ? 'Free' : formatMoney(totals?.shippingCharge, currencySymbol)}</strong></div>
                {toPaisa(totals?.taxAmount) > 0 && <div className="summary-row"><span>{settings.tax?.label || 'Tax'}</span><strong>{formatMoney(totals.taxAmount, currencySymbol)}</strong></div>}
                {toPaisa(totals?.discountAmount) > 0 && <div className="summary-row"><span>Discount</span><strong>−{formatMoney(totals.discountAmount, currencySymbol)}</strong></div>}
                <div className="summary-divider" />
                <div className="summary-row summary-total"><span>Total</span><strong>{formatMoney(totals?.grandTotal, currencySymbol)}</strong></div>
                <button type="button" className="btn btn-primary btn-block" onClick={goCheckout} disabled={!cart.canCheckout}>Proceed to checkout</button>
                {!cart.canCheckout && <p className="cart-note">Fix the marked items to continue.</p>}
                <p className="cart-note">Payment: Cash on Delivery.</p>
              </>
            )}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message="All items will be removed from your cart."
        confirmLabel="Clear cart"
        danger
        busy={clearing}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          setClearing(true);
          await cart.clearCart();
          setClearing(false);
          setConfirmClear(false);
        }}
      />
    </div>
  );
}
