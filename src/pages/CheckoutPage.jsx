import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { accountApi, checkoutApi } from '../api/storefront';
import { useApiQuery, invalidateQueries } from '../hooks/useApiQuery';
import { useAction } from '../hooks/useAction';
import { useSeo } from '../hooks/useCommon';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import AddressFields from '../components/forms/AddressFields';
import { validateAddress } from '../utils/address';
import Input, { Checkbox, Textarea } from '../components/ui/Input';
import Loader from '../components/common/Loader';
import { ErrorState, InlineError, Notice } from '../components/common/Feedback';
import { formatMoney, toPaisa } from '../utils/format';
import { isEmail, normalizePhone } from '../utils/validation';
import { fieldErrors } from '../utils/errors';
import { LIMITS } from '../constants';

const NEW = 'new';

function fromAddress(a) {
  return { fullName: a.fullName, phone: a.phone, address: a.addressLine, city: a.city, postalCode: a.postalCode || '' };
}

function OrderReview({ preview, symbol, taxLabel }) {
  const { items, totals } = preview;
  return (
    <aside className="cart-summary" aria-label="Order review">
      <h2>Order review</h2>
      <ul className="order-review-items">
        {items.map((item) => (
          <li className="review-item" key={item.productId}>
            <div>
              <div className="review-item-name">{item.name}</div>
              <div className="review-item-meta">{item.quantity} × {formatMoney(item.unitPrice, symbol)}</div>
            </div>
            <div className="review-item-total">{formatMoney(item.lineTotal, symbol)}</div>
          </li>
        ))}
      </ul>
      <div className="summary-divider" />
      <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(totals.subtotal, symbol)}</strong></div>
      <div className="summary-row"><span>Shipping</span><strong>{toPaisa(totals.shippingCharge) === 0 ? 'Free' : formatMoney(totals.shippingCharge, symbol)}</strong></div>
      {toPaisa(totals.taxAmount) > 0 && <div className="summary-row"><span>{taxLabel || 'Tax'}</span><strong>{formatMoney(totals.taxAmount, symbol)}</strong></div>}
      {toPaisa(totals.discountAmount) > 0 && <div className="summary-row"><span>Discount</span><strong>−{formatMoney(totals.discountAmount, symbol)}</strong></div>}
      <div className="summary-divider" />
      <div className="summary-row summary-total"><span>Grand total</span><strong>{formatMoney(totals.grandTotal, symbol)}</strong></div>
    </aside>
  );
}

function CheckoutForm({ preview, addresses, refetchPreview }) {
  const { customer } = useAuth();
  const { refresh: refreshCart } = useCart();
  const { settings, currencySymbol } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const [selected, setSelected] = useState(defaultAddress ? defaultAddress.id : NEW);
  const [values, setValues] = useState(() => ({
    ...(defaultAddress ? fromAddress(defaultAddress) : { fullName: customer?.fullName || '', phone: customer?.phone || '', address: '', city: '', postalCode: '' }),
    email: customer?.email || '',
    notes: '',
  }));
  const [saveAddress, setSaveAddress] = useState(false);
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [errors, setErrors] = useState({});
  const [priceChange, setPriceChange] = useState(null);
  const { run, pending, error } = useAction(checkoutApi.placeOrder);

  const pickAddress = (id) => {
    setSelected(id);
    setErrors({});
    if (id === NEW) {
      setValues((v) => ({ ...v, fullName: customer?.fullName || '', phone: customer?.phone || '', address: '', city: '', postalCode: '' }));
    } else {
      const a = addresses.find((x) => x.id === id);
      if (a) setValues((v) => ({ ...v, ...fromAddress(a) }));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = validateAddress(values, 'address');
    if (values.email && !isEmail(values.email)) next.email = 'Enter a valid email address.';
    if (values.notes.length > 1000) next.notes = 'Notes must be 1000 characters or fewer.';
    if (!codConfirmed) next.cod = 'Please confirm you will pay with Cash on Delivery.';
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    const body = {
      fullName: values.fullName.trim(),
      phone: normalizePhone(values.phone),
      email: values.email.trim() || undefined, // defaults to the account email
      address: values.address.trim(),
      city: values.city.trim(),
      postalCode: values.postalCode.trim() || undefined,
      notes: values.notes.trim() || undefined,
      paymentMethod: 'cod',
      expectedTotal: preview.totals.grandTotal,
    };

    try {
      const { data: order } = await run(body);
      if (selected === NEW && saveAddress && addresses.length < LIMITS.MAX_ADDRESSES) {
        accountApi.createAddress({
          fullName: body.fullName, phone: body.phone, addressLine: body.address, city: body.city, postalCode: body.postalCode || '',
        }).catch(() => { /* the order is placed; saving the address is optional */ });
      }
      invalidateQueries(['account', 'orders']);
      invalidateQueries(['home']);
      invalidateQueries(['products']);
      await refreshCart();
      navigate(`/order-success/${order.orderNumber}`, { replace: true, state: { order } });
    } catch (err) {
      switch (err.code) {
        case 'PRICE_CHANGED': {
          const d = err.details?.[0] || {};
          setPriceChange({ from: d.expectedTotal, to: d.currentTotal });
          refetchPreview();
          break;
        }
        case 'CART_ITEMS_UNAVAILABLE':
          toast.error('Some items in your cart are no longer available. Please review your cart.');
          await refreshCart();
          navigate('/cart', { replace: true });
          break;
        case 'CART_EMPTY':
          await refreshCart();
          navigate('/cart', { replace: true });
          break;
        default: {
          const fe = fieldErrors(err);
          setErrors(fe);
          if (!Object.keys(fe).length) toast.error(err);
        }
      }
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const showError = error && !['PRICE_CHANGED', 'CART_ITEMS_UNAVAILABLE', 'CART_EMPTY', 'VALIDATION_ERROR'].includes(error.code);

  return (
    <form className="checkout-layout" onSubmit={submit} noValidate>
      <div className="checkout-form">
        {priceChange && (
          <Notice type="warn">
            Prices changed since you opened checkout
            {priceChange.from && priceChange.to ? ` (total ${formatMoney(priceChange.from, currencySymbol)} → ${formatMoney(priceChange.to, currencySymbol)})` : ''}.
            Please review the updated total and place your order again.
          </Notice>
        )}
        {showError && <InlineError error={error} />}

        <section className="checkout-card">
          <h2>Delivery address</h2>
          {addresses.length > 0 && (
            <fieldset className="address-options">
              <legend className="visually-hidden">Choose a saved address</legend>
              {addresses.map((a) => (
                <label key={a.id} className={`payment-option ${selected === a.id ? 'selected' : ''}`}>
                  <input type="radio" name="address" checked={selected === a.id} onChange={() => pickAddress(a.id)} />
                  <div>
                    <strong>{a.label || 'Address'}{a.isDefault ? ' · Default' : ''}</strong>
                    <span>{a.fullName}, {a.phone} — {a.addressLine}, {a.city}{a.postalCode ? ` ${a.postalCode}` : ''}</span>
                  </div>
                </label>
              ))}
              <label className={`payment-option ${selected === NEW ? 'selected' : ''}`}>
                <input type="radio" name="address" checked={selected === NEW} onChange={() => pickAddress(NEW)} />
                <div><strong>Use a different address</strong></div>
              </label>
            </fieldset>
          )}
          <div className="form-stack" style={{ marginTop: addresses.length ? 18 : 0 }}>
            <AddressFields values={values} errors={errors} addressKey="address" onChange={(v) => setValues((prev) => ({ ...prev, ...v }))} disabled={pending} />
            <Input label="Email for order updates" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} hint="Defaults to your account email." disabled={pending} />
            <Textarea label="Delivery notes" maxLength={1000} rows={3} value={values.notes} onChange={set('notes')} error={errors.notes} placeholder="e.g. Call before delivery" disabled={pending} />
            {selected === NEW && addresses.length < LIMITS.MAX_ADDRESSES && (
              <Checkbox label="Save this address to my account" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
            )}
          </div>
        </section>

        <section className="checkout-card">
          <h2>Payment</h2>
          <div className="payment-option selected">
            <input type="radio" checked readOnly aria-label="Cash on Delivery" />
            <div><strong>Cash on Delivery</strong><span>Pay in cash when your order arrives. This is the only payment method available.</span></div>
          </div>
          <Checkbox
            className="cod-confirm"
            label={`I will pay ${formatMoney(preview.totals.grandTotal, currencySymbol)} in cash on delivery.`}
            checked={codConfirmed}
            onChange={(e) => { setCodConfirmed(e.target.checked); setErrors((er) => ({ ...er, cod: undefined })); }}
            error={errors.cod}
          />
        </section>
      </div>

      <div>
        <OrderReview preview={preview} symbol={currencySymbol} taxLabel={settings.tax?.label} />
        <div className="place-order-bar">
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={pending || !preview.canCheckout}>
            {pending ? 'Placing order…' : `Place order · ${formatMoney(preview.totals.grandTotal, currencySymbol)}`}
          </button>
          <p className="cart-note">By placing your order you agree to our <Link to="/terms">terms</Link>.</p>
        </div>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const cart = useCart();
  const { store } = useSettings();
  useSeo({ title: 'Checkout', siteName: store.name });

  // Wait for the guest-cart merge before asking for the preview.
  const enabled = cart.ready;
  const preview = useApiQuery(['checkout', 'preview'], (o) => checkoutApi.preview(o), { enabled });
  const addresses = useApiQuery(['account', 'addresses'], (o) => accountApi.addresses(o), { enabled });

  if (!enabled || (preview.loading && !preview.data) || (addresses.loading && !addresses.data)) {
    return <div className="page"><Loader message="Preparing checkout…" /></div>;
  }
  if (preview.error) return <div className="page"><div className="container"><ErrorState error={preview.error} onRetry={preview.refetch} /></div></div>;
  if (!preview.data?.items?.length) return <Navigate to="/cart" replace />;

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/cart">Cart</Link><span>/</span><span>Checkout</span></nav>
        <div className="page-header"><div><p className="eyebrow">Checkout</p><h1>Delivery and payment</h1></div></div>
        {!preview.data.canCheckout ? (
          <div className="empty-state">
            <h3>Your cart needs attention</h3>
            <p>Some items are unavailable or exceed the available stock.</p>
            <Link to="/cart" className="btn btn-primary">Review cart</Link>
          </div>
        ) : (
          <CheckoutForm preview={preview.data} addresses={addresses.data || []} refetchPreview={preview.refetch} />
        )}
      </div>
    </div>
  );
}
