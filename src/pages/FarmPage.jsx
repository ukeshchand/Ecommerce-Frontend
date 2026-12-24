import { Link } from 'react-router-dom';

export default function FarmPage() {
  const steps = [
    { num: '01', title: 'Responsible Farming', desc: 'Our pigs are raised in a managed farm environment with space, shelter, and daily care. We believe good meat starts with healthy animals.', img: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=900&q=80&auto=format&fit=crop' },
    { num: '02', title: 'Feeding & Nutrition', desc: 'We provide nutritious feed and clean water to support healthy growth. Consistent feeding practices contribute to the quality and taste of our pork.', img: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=900&q=80&auto=format&fit=crop' },
    { num: '03', title: 'Health Monitoring', desc: 'We monitor animal health regularly and maintain clean farm conditions. Healthy livestock is essential to safe, quality food.', img: 'https://images.unsplash.com/photo-1604848698030-c434ba08ece1?w=900&q=80&auto=format&fit=crop' },
    { num: '04', title: 'Careful Processing', desc: 'When orders are prepared, we handle processing with cleanliness and care to maintain freshness and quality.', img: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=900&q=80&auto=format&fit=crop' },
    { num: '05', title: 'Hygienic Packaging', desc: 'Cuts are packaged cleanly to preserve freshness and make delivery safe and convenient for our customers.', img: 'https://images.unsplash.com/photo-1602470520998-f4a52199a3d6?w=900&q=80&auto=format&fit=crop' },
    { num: '06', title: 'Delivery to You', desc: 'We deliver across Kathmandu Valley so you receive fresh pork at your doorstep, ready for your kitchen.', img: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=900&q=80&auto=format&fit=crop' },
  ];

  return (
    <div>
      <section className="page-hero">
        <div className="page-hero-bg"><img src="https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=1600&q=80&auto=format&fit=crop" alt="Farm" /><div className="page-hero-overlay" /></div>
        <div className="container page-hero-content">
          <p className="eyebrow">Our Farm</p>
          <h1>From Our Farm to Your Table</h1>
          <p>A transparent look at how we raise, handle, and deliver our pork with care and responsibility.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header center">
            <p className="eyebrow">Our Process</p>
            <h2>How We Work</h2>
            <p className="muted section-lead">Every step matters when it comes to quality and freshness.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {steps.map((s, i) => (
              <div key={s.num} style={{ display: 'grid', gridTemplateColumns: i % 2 === 0 ? '1fr 1fr' : '1fr 1fr', gap: 36, alignItems: 'center', padding: '28px 0', borderBottom: '1px solid #e8ece9' }} className="farm-step">
                <div style={{ order: i % 2 === 0 ? 1 : 2 }}>
                  <img src={s.img} alt={s.title} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 8, filter: 'saturate(0.75)' }} />
                </div>
                <div style={{ order: i % 2 === 0 ? 2 : 1, padding: '10px 0' }}>
                  <span style={{ fontFamily: 'var(--serif)', fontSize: '2.4rem', color: '#c9d8cf', fontWeight: 600, lineHeight: 1, display: 'block', marginBottom: 10 }}>{s.num}</span>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: 12, fontFamily: 'var(--serif)' }}>{s.title}</h3>
                  <p style={{ color: '#52605a', lineHeight: 1.9, maxWidth: 480 }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container cta-inner">
          <div>
            <p className="eyebrow">Ready to taste the difference?</p>
            <h2>Fresh from our farm, ready for your table.</h2>
            <p className="muted">Browse our products and place your order today.</p>
          </div>
          <div className="cta-actions">
            <Link to="/products" className="btn btn-primary">Shop Now</Link>
            <Link to="/contact" className="btn btn-ghost">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

