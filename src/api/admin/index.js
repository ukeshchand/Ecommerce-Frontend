import { http } from '../client';
import { ENDPOINTS } from '../endpoints';

const E = ENDPOINTS.admin;
const admin = 'admin';
const get = (path, query, opts) => http.get(path, { ...opts, query, auth: admin });
const post = (path, body) => http.post(path, body, { auth: admin });
const patch = (path, body) => http.patch(path, body, { auth: admin });
const del = (path) => http.del(path, { auth: admin });

export const adminAuthApi = {
  login: (body) => http.post(E.auth.login, body),
  me: (opts) => get(E.auth.me, undefined, opts),
  updateMe: (body) => patch(E.auth.me, body),
  changePassword: (body) => post(E.auth.changePassword, body),
  logout: () => post(E.auth.logout),
  forgotPassword: (body) => http.post(E.auth.forgotPassword, body),
  resetPassword: (body) => http.post(E.auth.resetPassword, body),
};

export const adminDashboardApi = {
  summary: (opts) => get(E.dashboard, undefined, opts),
  sales: (days, opts) => get(E.dashboardSales, { days }, opts),
};

export const adminCategoriesApi = {
  /** query: page, limit, q, status */
  list: (query, opts) => get(E.categories, query, opts),
  get: (id, opts) => get(E.category(id), undefined, opts),
  /** body: plain object or FormData (with `image`) */
  create: (body) => post(E.categories, body),
  update: (id, body) => patch(E.category(id), body),
  setStatus: (id, isActive) => patch(E.categoryStatus(id), { isActive }),
  remove: (id) => del(E.category(id)),
  removeImage: (id) => del(E.categoryImage(id)),
};

export const adminProductsApi = {
  /** query: page, limit, q, categoryId, status, featured, stock, sort */
  list: (query, opts) => get(E.products, query, opts),
  get: (id, opts) => get(E.product(id), undefined, opts),
  /** body: plain object or FormData (with `images` and `imageAltTexts[i]`) */
  create: (body) => post(E.products, body),
  /** JSON only, never stockQuantity or images */
  update: (id, body) => patch(E.product(id), body),
  remove: (id) => del(E.product(id)),
  setStatus: (id, isActive) => patch(E.productStatus(id), { isActive }),
  setFeatured: (id, isFeatured) => patch(E.productFeatured(id), { isFeatured }),
  /** body: exactly one of { quantity } or { adjustment } */
  updateStock: (id, body) => patch(E.productStock(id), body),
  /** FormData with `images` and `altTexts[i]` */
  uploadImages: (id, formData) => post(E.productImages(id), formData),
  updateImage: (id, imageId, body) => patch(E.productImage(id, imageId), body),
  deleteImage: (id, imageId) => del(E.productImage(id, imageId)),
};

export const adminOrdersApi = {
  /** query: page, limit, q, status, paymentStatus, customerId, from, to */
  list: (query, opts) => get(E.orders, query, opts),
  get: (id, opts) => get(E.order(id), undefined, opts),
  /** Returns the invoice HTML as a string. */
  invoice: (id, opts) => http.get(E.orderInvoice(id), { ...opts, auth: admin, responseType: 'text' }),
  updateStatus: (id, body) => patch(E.orderStatus(id), body),
  cancel: (id, reason) => post(E.orderCancel(id), { reason }),
  updateDelivery: (id, body) => patch(E.orderDelivery(id), body),
  payment: (id, opts) => get(E.orderPayment(id), undefined, opts),
  updatePayment: (id, body) => patch(E.orderPayment(id), body),
};

export const adminPaymentsApi = {
  /** query: page, limit, q, status, method */
  list: (query, opts) => get(E.payments, query, opts),
};

export const adminCustomersApi = {
  /** query: page, limit, q, status */
  list: (query, opts) => get(E.customers, query, opts),
  get: (id, opts) => get(E.customer(id), undefined, opts),
  orders: (id, query, opts) => get(E.customerOrders(id), query, opts),
  setStatus: (id, isActive) => patch(E.customerStatus(id), { isActive }),
};

export const adminBannersApi = {
  list: (opts) => get(E.banners, undefined, opts),
  get: (id, opts) => get(E.banner(id), undefined, opts),
  /** FormData with a required `image` */
  create: (formData) => post(E.banners, formData),
  /** FormData when replacing the image, otherwise a plain object */
  update: (id, body) => patch(E.banner(id), body),
  remove: (id) => del(E.banner(id)),
};

export const adminSettingsApi = {
  get: (opts) => get(E.settings, undefined, opts),
  /** group: store | shipping | tax | social | notifications | seo | pages. Send only changed fields. */
  updateGroup: (group, body) => patch(E.settingsGroup(group), body),
  uploadLogo: (file) => {
    const form = new FormData();
    form.append('logo', file);
    return post(E.settingsLogo, form);
  },
  removeLogo: () => del(E.settingsLogo),
};
