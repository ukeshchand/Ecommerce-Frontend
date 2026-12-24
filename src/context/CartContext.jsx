import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cartApi } from '../api/storefront';
import { storage } from '../utils/storage';
import { toPaisa, paisaToString } from '../utils/format';
import { STORAGE_KEYS, LIMITS } from '../constants';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { errorMessage } from '../utils/errors';

/*
 * Guests: the cart lives in localStorage as [{ productId, quantity }]. A display
 * snapshot (name, image, price) is kept alongside so the cart page can render;
 * it is never sent to the server and never treated as an authoritative price.
 *
 * Logged-in customers: the server cart is the source of truth. Every cart
 * endpoint returns the full Cart, which replaces local state.
 */
const CartContext = createContext(null);

const loadGuest = () => {
  const raw = storage.get(STORAGE_KEYS.GUEST_CART, []);
  return Array.isArray(raw) ? raw.filter((i) => i && i.productId && i.quantity > 0) : [];
};

const maxFor = (available) => Math.max(0, Math.min(LIMITS.MAX_CART_QUANTITY, Number(available ?? LIMITS.MAX_CART_QUANTITY)));

function snapshotOf(product) {
  return {
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    image: product.image || (product.images?.[0] ? { url: product.images[0].url, altText: product.images[0].altText } : null),
    unitPrice: product.price,
    regularPrice: product.regularPrice,
    salePrice: product.salePrice,
    availableQuantity: product.stockQuantity,
  };
}

const REASONS = {
  UNAVAILABLE: 'is no longer available and was not added',
  OUT_OF_STOCK: 'is out of stock and was not added',
  INSUFFICIENT_STOCK: 'had limited stock',
};

export function CartProvider({ children }) {
  const { status: authStatus, customer } = useAuth();
  const toast = useToast();
  const [guestItems, setGuestItems] = useState(loadGuest);
  // Server cart tagged with the customer it belongs to, so a previous user's cart is never shown.
  const [server, setServer] = useState({ ownerId: null, cart: null });
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const syncedFor = useRef(null);
  const isAuthed = authStatus === 'authed';
  const ownerId = isAuthed ? customer?.id ?? null : null;
  const loaded = Boolean(ownerId) && server.ownerId === ownerId;
  const serverCart = loaded ? server.cart : null;
  const syncing = Boolean(ownerId) && !loaded;
  const setServerCart = useCallback((cart) => setServer({ ownerId, cart }), [ownerId]);

  useEffect(() => { storage.set(STORAGE_KEYS.GUEST_CART, guestItems); }, [guestItems]);

  /* After login/register: merge the guest cart once, then use the server cart. */
  useEffect(() => {
    if (authStatus === 'loading') return;
    if (!isAuthed || !customer) {
      syncedFor.current = null;
      return;
    }
    if (syncedFor.current === customer.id) return; // StrictMode re-run or re-render: already synced
    const id = customer.id;
    syncedFor.current = id;

    const guest = loadGuest();
    (async () => {
      try {
        if (guest.length) {
          const items = guest.slice(0, LIMITS.MAX_MERGE_ITEMS).map((i) => ({
            productId: i.productId,
            quantity: Math.min(LIMITS.MAX_CART_QUANTITY, Math.max(1, Math.floor(i.quantity))),
          }));
          try {
            const { data } = await cartApi.merge(items);
            setGuestItems([]);
            storage.remove(STORAGE_KEYS.GUEST_CART);
            const { adjustments = [], ...cart } = data;
            setServer({ ownerId: id, cart });
            adjustments.forEach((a) => {
              const name = guest.find((g) => g.productId === a.productId)?.name || 'An item';
              const extra = a.reason === 'INSUFFICIENT_STOCK' ? ` (requested ${a.requested}, added ${a.added})` : '';
              toast.info(`${name} ${REASONS[a.reason] || 'was adjusted'}${extra}.`);
            });
            return;
          } catch (err) {
            if (err.status === 400 || err.status === 422) {
              // Guest data the server cannot accept: drop it rather than retry forever.
              setGuestItems([]);
              toast.error('Some items from your guest cart could not be added.');
            } else {
              toast.error(err, 'Could not merge your guest cart. Your items are kept on this device.');
              syncedFor.current = null;
            }
          }
        }
        const { data } = await cartApi.get();
        setServer({ ownerId: id, cart: data });
      } catch (err) {
        if (err.status !== 401) toast.error(err, 'Could not load your cart.');
        setServer({ ownerId: id, cart: null }); // stop waiting; the cart page can refresh
      }
    })();
  }, [authStatus, isAuthed, customer, toast]);

  const withPending = useCallback(async (productId, fn) => {
    setPendingIds((s) => new Set(s).add(productId));
    try {
      return await fn();
    } finally {
      setPendingIds((s) => { const n = new Set(s); n.delete(productId); return n; });
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isAuthed) return null;
    try {
      const { data } = await cartApi.get();
      setServerCart(data);
      return data;
    } catch (err) {
      if (err.status !== 401) toast.error(err);
      return null;
    }
  }, [isAuthed, toast, setServerCart]);

  /** Server mutation: replace the cart with the response; on a stock conflict, refresh it. */
  const mutate = useCallback(async (productId, call, successMessage) => {
    try {
      const { data, message } = await withPending(productId, call);
      setServerCart(data);
      if (successMessage) toast.success(message || successMessage);
      return true;
    } catch (err) {
      if (err.status === 401) return false;
      if (err.code === 'INSUFFICIENT_STOCK' && err.details?.[0]?.available !== undefined) {
        toast.error(`Only ${err.details[0].available} more can be added for this product.`);
      } else {
        toast.error(errorMessage(err));
      }
      if (err.status === 409 || err.status === 404) refresh();
      return false;
    }
  }, [withPending, toast, refresh, setServerCart]);

  const addItem = useCallback(async (product, quantity = 1) => {
    const qty = Math.max(1, Math.floor(quantity));
    if (isAuthed) return mutate(product.id, () => cartApi.addItem(product.id, qty), 'Added to cart');

    if (!product.inStock) { toast.error('This product is out of stock.'); return false; }
    const max = maxFor(product.stockQuantity);
    const existing = guestItems.find((i) => i.productId === product.id);
    const nextQty = (existing?.quantity || 0) + qty;
    if (nextQty > max) {
      toast.error(`You can add at most ${max} of this product.`);
      return false;
    }
    setGuestItems((list) => (existing
      ? list.map((i) => (i.productId === product.id ? { ...i, ...snapshotOf(product), quantity: nextQty } : i))
      : [...list, { productId: product.id, quantity: qty, ...snapshotOf(product) }]));
    toast.success('Added to cart');
    return true;
  }, [isAuthed, mutate, guestItems, toast]);

  const updateQuantity = useCallback(async (productId, quantity) => {
    const qty = Math.floor(quantity);
    if (qty < 1) return false;
    if (isAuthed) return mutate(productId, () => cartApi.updateItem(productId, qty));
    setGuestItems((list) => list.map((i) => (i.productId === productId
      ? { ...i, quantity: Math.min(qty, maxFor(i.availableQuantity)) }
      : i)));
    return true;
  }, [isAuthed, mutate]);

  const removeItem = useCallback(async (productId) => {
    if (isAuthed) return mutate(productId, () => cartApi.removeItem(productId));
    setGuestItems((list) => list.filter((i) => i.productId !== productId));
    return true;
  }, [isAuthed, mutate]);

  const clearCart = useCallback(async () => {
    if (isAuthed) return mutate('__all__', () => cartApi.clear());
    setGuestItems([]);
    return true;
  }, [isAuthed, mutate]);

  const value = useMemo(() => {
    let items;
    let totals = null;
    let canCheckout;
    let estimatedSubtotal = null;

    if (isAuthed) {
      items = serverCart?.items || [];
      totals = serverCart?.totals || null;
      canCheckout = Boolean(serverCart?.canCheckout);
    } else {
      let paisa = 0;
      items = guestItems.map((i) => {
        const unit = toPaisa(i.unitPrice);
        if (unit !== null) paisa += unit * i.quantity;
        return {
          ...i,
          lineTotal: unit !== null ? paisaToString(unit * i.quantity) : null,
          issue: null,
        };
      });
      estimatedSubtotal = paisaToString(paisa);
      canCheckout = items.length > 0;
    }

    return {
      isGuest: !isAuthed,
      ready: authStatus !== 'loading' && (!isAuthed || loaded),
      syncing,
      items,
      totals,
      canCheckout,
      estimatedSubtotal,
      paymentMethods: serverCart?.paymentMethods || ['cod'],
      count: items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
      isPending: (productId) => pendingIds.has(productId) || pendingIds.has('__all__'),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refresh,
      setServerCart,
    };
  }, [isAuthed, authStatus, loaded, syncing, serverCart, guestItems, pendingIds, addItem, updateQuantity, removeItem, clearCart, refresh, setServerCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// Context hook lives with its provider (standard pattern).
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
