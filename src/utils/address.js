import { isPhone } from './validation';

/** Shared rules for address-like forms. `addressKey` is "addressLine" (saved addresses) or "address" (checkout). */
export function validateAddress(values, addressKey = 'addressLine') {
  const errors = {};
  if (!values.fullName?.trim()) errors.fullName = 'Enter the recipient name.';
  else if (values.fullName.trim().length > 120) errors.fullName = 'Name must be 120 characters or fewer.';
  if (!isPhone(values.phone)) errors.phone = 'Enter a valid phone number (7–15 digits).';
  if (!values[addressKey]?.trim()) errors[addressKey] = 'Enter the street address.';
  else if (values[addressKey].trim().length > 500) errors[addressKey] = 'Address must be 500 characters or fewer.';
  if (!values.city?.trim()) errors.city = 'Enter the city.';
  else if (values.city.trim().length > 100) errors.city = 'City must be 100 characters or fewer.';
  if (values.postalCode && values.postalCode.trim().length > 20) errors.postalCode = 'Postal code must be 20 characters or fewer.';
  return errors;
}
