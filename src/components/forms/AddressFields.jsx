import Input from '../ui/Input';

export default function AddressFields({ values, errors = {}, onChange, addressKey = 'addressLine', disabled }) {
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });
  return (
    <>
      <div className="form-row">
        <Input label="Full name" autoComplete="name" required maxLength={120} value={values.fullName || ''} onChange={set('fullName')} error={errors.fullName} disabled={disabled} />
        <Input label="Phone" type="tel" autoComplete="tel" required value={values.phone || ''} onChange={set('phone')} error={errors.phone} disabled={disabled} />
      </div>
      <Input label="Street address" autoComplete="street-address" required maxLength={500} value={values[addressKey] || ''} onChange={set(addressKey)} error={errors[addressKey]} disabled={disabled} />
      <div className="form-row">
        <Input label="City" autoComplete="address-level2" required maxLength={100} value={values.city || ''} onChange={set('city')} error={errors.city} disabled={disabled} />
        <Input label="Postal code" autoComplete="postal-code" maxLength={20} value={values.postalCode || ''} onChange={set('postalCode')} error={errors.postalCode} disabled={disabled} />
      </div>
    </>
  );
}
