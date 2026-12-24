/**
 * Built-in details about Labung Agro & Cold Store.
 *
 * Used by the home, About and Contact pages. Anything the admin sets in
 * Admin › Store settings (name, tagline, phone, email, address) or writes in
 * the About / Contact page content takes priority over these values.
 *
 * Contact fields are left null on purpose: fill them in here, or better,
 * in Admin › Store settings so the header, footer and contact page all match.
 */
export const BUSINESS = {
  name: import.meta.env.VITE_APP_NAME || 'Labung Agro & Cold Store',
  tagline: 'Fresh pork from our own farm, kept cold and delivered across Kathmandu Valley.',
  location: 'Kathmandu, Nepal',
  serviceArea: 'Kathmandu Valley',

  // Contact details: null until real values are added.
  phone: null,
  whatsapp: null,
  email: null,
  address: null,
  hours: null, // e.g. 'Sunday–Friday, 7:00 AM – 7:00 PM'

  // Stock photos already used by the Our Farm / Quality pages. Replace with real farm photos when available.
  images: {
    farm: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=1200&q=80&auto=format&fit=crop',
    hygiene: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=1600&q=80&auto=format&fit=crop',
    delivery: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=1600&q=80&auto=format&fit=crop',
  },

  intro: [
    'Labung Agro & Cold Store is a family-run pig farm and cold store in Kathmandu, Nepal. We raise our own pigs, prepare the meat with care, and keep it chilled in our cold store until it reaches your kitchen.',
    'Because we control every step, from feeding and animal care to cutting, packing and delivery, we can promise pork that is fresh, clean and honestly priced.',
  ],

  highlights: [
    { title: 'Raised on our own farm', text: 'Our pigs are raised in a managed farm with clean water, nutritious feed and daily health checks.' },
    { title: 'Cold-chain storage', text: 'Meat is chilled and stored in our own cold store, so it stays fresh from the farm to your door.' },
    { title: 'Clean, hygienic handling', text: 'Cuts are prepared on clean surfaces with clean tools and packed securely for transport.' },
    { title: 'Delivered to your door', text: 'We deliver across Kathmandu Valley. Pay with Cash on Delivery when your order arrives.' },
  ],

  story: [
    'Labung Agro & Cold Store started with a simple idea: people in Kathmandu should be able to buy pork they can trust, straight from the farm that raised it.',
    'We look after our animals ourselves, with proper space, shelter, feed and regular health monitoring. When an order comes in, the meat is prepared hygienically, packed cleanly and kept cold in our cold store until it is delivered.',
    'Our farm-direct model means fewer middlemen, less time in transit and a clear answer to the question “where does this meat come from?”.',
  ],

  // Owner's message on the About page. PLACEHOLDER: replace the name, role, photo and words with the real ones.
  // For the photo, put the image in public/images/ and point `photo` at it (e.g. '/images/owner.jpg').
  owner: {
    name: 'Owner Name',
    role: 'Founder & Owner',
    photo: '/images/owner-placeholder.svg',
    quote: 'When I started this farm, I made one promise: I would only sell pork that I would happily serve to my own family.',
    message: [
      'Every pig on our farm is raised with care, fed well and checked every day. We prepare the meat cleanly and keep it cold until it reaches your door.',
      'Thank you for trusting us with your table. If you ever have a question or a suggestion, I would love to hear from you.',
    ],
  },

  values: [
    { title: 'Freshness', text: 'Short time from farm to table, with cold storage at every step.' },
    { title: 'Hygiene', text: 'Clean processing, clean packaging and careful handling.' },
    { title: 'Animal care', text: 'Healthy animals raised with space, good feed and regular checks.' },
    { title: 'Honest pricing', text: 'Clear prices in NPR and no hidden charges at checkout.' },
    { title: 'Reliable delivery', text: 'Orders delivered across Kathmandu Valley, paid on delivery.' },
    { title: 'Customer care', text: 'Questions about a cut or an order? We are happy to help.' },
  ],
};

/** Backend placeholder store name that should not be shown to shoppers. */
export const PLACEHOLDER_STORE_NAMES = ['My Store'];
