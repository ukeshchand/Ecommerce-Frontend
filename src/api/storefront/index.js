import { http } from '../client';
import { ENDPOINTS } from '../endpoints';

const S = ENDPOINTS.storefront;
const A = ENDPOINTS.auth;
const ACC = ENDPOINTS.account;
const C = ENDPOINTS.cart;
const CO = ENDPOINTS.checkout;
const customer = 'customer';

/* Public catalog and content */
export const catalogApi = {
  home: (opts) => http.get(S.home, opts),
  settings: (opts) => http.get(S.settings, opts),
  page: (page, opts) => http.get(S.page(page), opts),
  categories: (opts) => http.get(S.categories, opts),
  category: (slug, opts) => http.get(S.category(slug), opts),
  /** query: page, limit, q, category, minPrice, maxPrice, inStock, featured, sort */
  products: (query, opts) => http.get(S.products, { ...opts, query }),
  product: (slug, opts) => http.get(S.product(slug), opts),
  banners: (opts) => http.get(S.banners, opts),
};

/* Customer authentication */
export const customerAuthApi = {
  register: (body) => http.post(A.register, body),
  login: (body) => http.post(A.login, body),
  me: (opts) => http.get(A.me, { ...opts, auth: customer }),
  logout: () => http.post(A.logout, undefined, { auth: customer }),
  changePassword: (body) => http.post(A.changePassword, body, { auth: customer }),
  forgotPassword: (body) => http.post(A.forgotPassword, body),
  resetPassword: (body) => http.post(A.resetPassword, body),
};

/* Profile, addresses and orders */
export const accountApi = {
  profile: (opts) => http.get(ACC.profile, { ...opts, auth: customer }),
  updateProfile: (body) => http.patch(ACC.profile, body, { auth: customer }),
  addresses: (opts) => http.get(ACC.addresses, { ...opts, auth: customer }),
  createAddress: (body) => http.post(ACC.addresses, body, { auth: customer }),
  updateAddress: (id, body) => http.patch(ACC.address(id), body, { auth: customer }),
  deleteAddress: (id) => http.del(ACC.address(id), { auth: customer }),
  /** query: page, limit, status */
  orders: (query, opts) => http.get(ACC.orders, { ...opts, query, auth: customer }),
  order: (orderNumber, opts) => http.get(ACC.order(orderNumber), { ...opts, auth: customer }),
  cancelOrder: (orderNumber, body) => http.post(ACC.cancelOrder(orderNumber), body, { auth: customer }),
};

/* Server cart: every call resolves to the full Cart object in `data`. */
export const cartApi = {
  get: (opts) => http.get(C.root, { ...opts, auth: customer }),
  addItem: (productId, quantity) => http.post(C.items, { productId, quantity }, { auth: customer }),
  updateItem: (productId, quantity) => http.patch(C.item(productId), { quantity }, { auth: customer }),
  removeItem: (productId) => http.del(C.item(productId), { auth: customer }),
  clear: () => http.del(C.root, { auth: customer }),
  merge: (items) => http.post(C.merge, { items }, { auth: customer }),
};

export const checkoutApi = {
  preview: (opts) => http.get(CO.preview, { ...opts, auth: customer }),
  placeOrder: (body) => http.post(CO.place, body, { auth: customer }),
};
