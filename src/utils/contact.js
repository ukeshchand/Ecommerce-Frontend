/** `tel:` link for a display phone number such as "+977-9800000000". */
export const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`;

/** wa.me link. Local 10-digit Nepali mobile numbers get the 977 country code. */
export function whatsappHref(phone) {
  let digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('9')) digits = `977${digits}`;
  return `https://wa.me/${digits}`;
}

export const mapsHref = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const SOCIAL_LABELS = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', x: 'X' };
