/**
 * Field definitions per settings group (PATCH /admin/settings/:group).
 * Only these keys are ever sent: the endpoint rejects unknown fields.
 *
 * type: text | email | url | money | number | bool | markdown
 * nullable: empty input clears the value (null for money, "" for text)
 */
export const SETTINGS_GROUPS = [
  {
    key: 'store',
    title: 'Store information',
    description: 'Shown in the header, footer, emails and invoices.',
    fields: [
      { key: 'name', label: 'Store name', type: 'text', required: true, max: 120 },
      { key: 'tagline', label: 'Tagline', type: 'text', max: 255, nullable: true },
      { key: 'email', label: 'Contact email', type: 'email', nullable: true },
      { key: 'phone', label: 'Contact phone', type: 'text', max: 30, nullable: true },
      { key: 'address', label: 'Address', type: 'textarea', max: 500, nullable: true },
    ],
  },
  {
    key: 'shipping',
    title: 'Shipping',
    description: 'Shipping is added to every order unless the subtotal reaches the free-shipping threshold.',
    fields: [
      { key: 'defaultCharge', label: 'Default shipping charge (Rs.)', type: 'money', required: true },
      { key: 'freeShippingThreshold', label: 'Free shipping from (Rs.)', type: 'money', nullable: true, hint: 'Leave empty to disable free shipping.' },
    ],
  },
  {
    key: 'tax',
    title: 'Tax',
    description: 'When enabled, the percentage is applied to the item subtotal. Shipping is not taxed.',
    fields: [
      { key: 'enabled', label: 'Charge tax on orders', type: 'bool' },
      { key: 'label', label: 'Tax label', type: 'text', required: true, max: 30, hint: 'e.g. VAT' },
      { key: 'percentage', label: 'Percentage', type: 'number', required: true, min: 0, max: 100 },
    ],
  },
  {
    key: 'social',
    title: 'Social media',
    description: 'Full URLs, shown in the footer. Leave empty to hide.',
    fields: ['facebook', 'instagram', 'tiktok', 'youtube', 'x'].map((k) => ({
      key: k, label: k === 'x' ? 'X (Twitter)' : k.charAt(0).toUpperCase() + k.slice(1), type: 'url', nullable: true,
    })),
  },
  {
    key: 'seo',
    title: 'SEO',
    description: 'Default title and description for search engines.',
    fields: [
      { key: 'metaTitle', label: 'Meta title', type: 'text', max: 160, nullable: true },
      { key: 'metaDescription', label: 'Meta description', type: 'textarea', max: 320, nullable: true },
    ],
  },
  {
    key: 'notifications',
    title: 'Notifications',
    description: 'Order emails sent by the store.',
    fields: [
      { key: 'sendCustomerOrderEmails', label: 'Email customers about their orders', type: 'bool' },
      { key: 'sendAdminOrderEmails', label: 'Email the admin about new orders', type: 'bool' },
      { key: 'adminNotificationEmail', label: 'Admin notification email', type: 'email', nullable: true },
    ],
  },
  {
    key: 'pages',
    title: 'Content pages',
    description: 'Plain text or Markdown. Shown at /about, /contact, /privacy-policy and /terms.',
    fields: [
      { key: 'aboutUs', label: 'About Us', type: 'markdown', max: 50000, nullable: true },
      { key: 'contactUs', label: 'Contact Us', type: 'markdown', max: 50000, nullable: true },
      { key: 'privacyPolicy', label: 'Privacy Policy', type: 'markdown', max: 50000, nullable: true },
      { key: 'termsAndConditions', label: 'Terms and Conditions', type: 'markdown', max: 50000, nullable: true },
    ],
  },
];
