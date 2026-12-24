export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Store';

export const STORAGE_KEYS = {
  GUEST_CART: 'guestCart',
};

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed'];

export const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  paid: 'Paid',
  failed: 'Failed',
  active: 'Active',
  inactive: 'Inactive',
};

/** Payment status changes the backend allows (guide 3.6). */
export const PAYMENT_TRANSITIONS = {
  pending: ['paid', 'failed'],
  failed: ['pending', 'paid'],
  paid: ['pending'],
};

export const PAYMENT_METHOD_LABELS = { cod: 'Cash on Delivery' };

export const PRODUCT_SORTS = [
  { value: 'latest', label: 'Latest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name (A–Z)' },
];

export const ADMIN_PRODUCT_SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'name', label: 'Name' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'stock_asc', label: 'Stock: low to high' },
];

/** Content pages: route path ↔ backend page key. */
export const CONTENT_PAGES = [
  { key: 'aboutUs', path: '/about', title: 'About Us' },
  { key: 'contactUs', path: '/contact', title: 'Contact Us' },
  { key: 'privacyPolicy', path: '/privacy-policy', title: 'Privacy Policy' },
  { key: 'termsAndConditions', path: '/terms', title: 'Terms and Conditions' },
];

export const LIMITS = {
  MAX_CART_QUANTITY: 100,
  MAX_MERGE_ITEMS: 50,
  MAX_ADDRESSES: 10,
  MAX_PRODUCT_IMAGES: 10,
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
};

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');

export const SALES_RANGES = [7, 30, 90, 180, 365];
