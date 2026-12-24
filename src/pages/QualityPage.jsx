export default function QualityPage() {
  return (
    <div>
      <section className="page-hero">
        <div className="page-hero-bg"><img src="https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=1600&q=80&auto=format&fit=crop" alt="Fresh meat preparation" /><div className="page-hero-overlay" /></div>
        <div className="container page-hero-content">
          <p className="eyebrow">Quality & Hygiene</p>
          <h1>Handled With Care. Delivered With Confidence.</h1>
          <p>We follow clean handling practices and careful packaging to deliver fresh, safe pork to our customers.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Our Standards</p>
            <h2>Quality You Can Trust</h2>
            <p className="muted section-lead">We take practical steps to keep our products fresh, clean, and handled responsibly.</p>
          </div>
          <div className="content-grid">
            {[
              { title: 'Clean Processing', text: 'We maintain cleanliness during handling and processing. Tools and surfaces are kept clean, and products are handled with care to reduce contamination risk.' },
              { title: 'Freshness First', text: 'We prepare orders to maintain freshness and aim to deliver promptly within Kathmandu Valley. Our farm-direct model reduces unnecessary storage time.' },
              { title: 'Careful Packaging', text: 'Products are packed cleanly and securely for transport. Proper packaging helps preserve quality and makes handling safer for customers.' },
              { title: 'Responsible Sourcing', text: 'Our pork comes from our own managed farm. This gives us better control over animal care, feeding, and overall product quality.' },
              { title: 'Temperature & Handling', text: 'We handle products responsibly and encourage customers to refrigerate or cook promptly after delivery for best quality and safety.' },
              { title: 'Transparent Communication', text: 'We provide clear product information, pricing, and order confirmation. If you have questions about a cut or order, we’re happy to help.' },
            ].map((c) => (
              <div className="info-card" key={c.title}>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <div className="content-grid">
            <div className="info-card">
              <h3>Safe Handling Tips for Customers</h3>
              <ul>
                <li>Refrigerate pork promptly after delivery (ideally below 4°C).</li>
                <li>Cook pork thoroughly before consumption.</li>
                <li>Use clean utensils and surfaces when handling raw meat.</li>
                <li>Keep raw pork separate from ready-to-eat foods.</li>
                <li>Wash hands before and after handling raw meat.</li>
                <li>For best quality, consume fresh products within the recommended time.</li>
              </ul>
            </div>
            <div className="info-card">
              <h3>Business & Compliance</h3>
              <p style={{ marginBottom: 12 }}>We operate as a local farming and meat supply business in Kathmandu, Nepal. Business registration and food-related compliance details can be provided upon request and will be kept up to date by the business owner.</p>
              <p style={{ marginBottom: 12 }}><strong>Note:</strong> Specific certifications or licenses should only be displayed when officially obtained. This section is editable by the administrator.</p>
              <p className="muted" style={{ fontSize: 14 }}>For verification or business inquiries, please contact us directly.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

