import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const categories = [
  { name: 'Fresh Pork', slug: 'fresh-pork', description: 'Freshly processed farm pork cuts, handled with care.', display_order: 1 },
  { name: 'Pork Belly', slug: 'pork-belly', description: 'Rich, flavorful belly cuts ideal for roasting and BBQ.', display_order: 2 },
  { name: 'Pork Ribs', slug: 'pork-ribs', description: 'Tender ribs perfect for grilling and slow cooking.', display_order: 3 },
  { name: 'Pork Chops', slug: 'pork-chops', description: 'Thick, juicy chops for everyday meals.', display_order: 4 },
  { name: 'Pork Leg', slug: 'pork-leg', description: 'Lean leg cuts for curry, roast, and boneless prep.', display_order: 5 },
  { name: 'Pork Mince', slug: 'pork-mince', description: 'Freshly minced pork for momo, sausages, and keema.', display_order: 6 },
  { name: 'Pork Sausage', slug: 'pork-sausage', description: 'House-prepared sausages with balanced seasoning.', display_order: 7 },
  { name: 'Special Cuts', slug: 'special-cuts', description: 'Specialty cuts for traditional and premium dishes.', display_order: 8 },
];

const products = [
  { name: 'Fresh Pork Belly (Skin-on)', slug: 'fresh-pork-belly-skin-on', category: 'pork-belly', price: 850, stock: 45, featured: true, image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=1200&q=80&auto=format&fit=crop', desc: 'Premium skin-on pork belly with balanced fat and meat. Ideal for crispy roast, sekuwa, and BBQ. Processed on order for maximum freshness.' },
  { name: 'Pork Ribs Rack', slug: 'pork-ribs-rack', category: 'pork-ribs', price: 920, stock: 30, featured: true, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&q=80&auto=format&fit=crop', desc: 'Meaty rib racks, trimmed and cleaned. Perfect for slow cooking, grilling, or sticky glazed ribs.' },
  { name: 'Pork Shoulder Curry Cut', slug: 'pork-shoulder-curry-cut', category: 'fresh-pork', price: 780, stock: 60, featured: true, image: 'https://images.unsplash.com/photo-1602470520998-f4a52199a3d6?w=1200&q=80&auto=format&fit=crop', desc: 'Well-marbled shoulder cut into curry-size pieces. A versatile everyday choice for Nepali-style pork curry.' },
  { name: 'Lean Pork Mince', slug: 'lean-pork-mince', category: 'pork-mince', price: 760, stock: 40, featured: true, image: 'https://images.unsplash.com/photo-1603048297172-c92544798d5a?w=1200&q=80&auto=format&fit=crop', desc: 'Freshly minced lean pork, prepared hygienically. Great for momo, meatballs, burgers, and keema.' },
  { name: 'Pork Chops (Bone-in)', slug: 'pork-chops-bone-in', category: 'pork-chops', price: 820, stock: 35, featured: false, image: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=1200&q=80&auto=format&fit=crop', desc: 'Thick bone-in chops with a tender bite. Excellent for pan-sear or grill.' },
  { name: 'Pork Leg Boneless', slug: 'pork-leg-boneless', category: 'pork-leg', price: 800, stock: 25, featured: false, image: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=1200&q=80&auto=format&fit=crop', desc: 'Boneless leg cut, lean and clean. Suitable for roast, steak, or diced preparations.' },
  { name: 'House Pork Sausage', slug: 'house-pork-sausage', category: 'pork-sausage', price: 950, stock: 20, featured: false, image: 'https://images.unsplash.com/photo-1593039715492-df4ab82504e6?w=1200&q=80&auto=format&fit=crop', desc: 'Seasoned in-house pork sausages made from quality farm meat. No unnecessary fillers.' },
  { name: 'Pork Belly Sliced', slug: 'pork-belly-sliced', category: 'pork-belly', price: 880, stock: 30, featured: false, image: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=1200&q=80&auto=format&fit=crop', desc: 'Conveniently sliced belly for hotpot, grill, and quick pan dishes.' },
  { name: 'Special Pork Sekuwa Cut', slug: 'special-pork-sekuwa-cut', category: 'special-cuts', price: 840, stock: 28, featured: true, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80&auto=format&fit=crop', desc: 'Cut and sized for authentic Nepali sekuwa. Marinate and grill for best results.' },
  { name: 'Fresh Pork Liver', slug: 'fresh-pork-liver', category: 'special-cuts', price: 550, stock: 15, featured: false, image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=1200&q=80&auto=format&fit=crop', desc: 'Freshly cleaned pork liver, handled under hygienic conditions. Best consumed same day.' },
];

const areas = [
  { name: 'Kathmandu Metro (Ring Road)', charge: 100 },
  { name: 'Lalitpur', charge: 150 },
  { name: 'Bhaktapur', charge: 200 },
  { name: 'Kirtipur', charge: 150 },
  { name: 'Budhanilkantha', charge: 180 },
  { name: 'Tokha', charge: 180 },
  { name: 'Outside Ring Road (Kathmandu)', charge: 200 },
];

async function run() {
  console.log('Seeding database...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const c of categories) {
      await client.query(
        `INSERT INTO categories (name, slug, description, display_order, is_active)
         VALUES ($1,$2,$3,$4,TRUE) ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description, display_order=EXCLUDED.display_order`,
        [c.name, c.slug, c.description, c.display_order]
      );
    }

    const catRes = await client.query('SELECT id, slug FROM categories');
    const catMap = new Map(catRes.rows.map((r) => [r.slug, r.id]));

    for (const p of products) {
      await client.query(
        `INSERT INTO products (category_id, name, slug, description, price_per_kg, stock_kg, min_order_kg, unit_label, is_featured, is_active, image_url)
         VALUES ($1,$2,$3,$4,$5,$6,0.5,'kg',$7,TRUE,$8)
         ON CONFLICT (slug) DO UPDATE SET
           category_id=EXCLUDED.category_id, name=EXCLUDED.name, description=EXCLUDED.description,
           price_per_kg=EXCLUDED.price_per_kg, stock_kg=EXCLUDED.stock_kg, is_featured=EXCLUDED.is_featured, image_url=EXCLUDED.image_url`,
        [catMap.get(p.category) || null, p.name, p.slug, p.desc, p.price, p.stock, p.featured, p.image]
      );
    }

    for (const a of areas) {
      await client.query(
        `INSERT INTO delivery_areas (name, delivery_charge, is_active) VALUES ($1,$2,TRUE)
         ON CONFLICT (name) DO UPDATE SET delivery_charge=EXCLUDED.delivery_charge`,
        [a.name, a.charge]
      );
    }

    await client.query(
      `INSERT INTO coupons (code, type, value, min_order_amount, is_active)
       VALUES ('WELCOME100','flat',100,1000,TRUE)
       ON CONFLICT (code) DO NOTHING`
    );

    const testimonials = [
      ['Suman Shrestha', 'Kirtipur', 5, 'Very fresh pork and clean packaging. Delivery was on time and the meat quality was excellent.'],
      ['Anita Maharjan', 'Lalitpur', 5, 'Ordered pork belly for a family gathering. Everyone loved it. Will order again.'],
      ['Ramesh Karki', 'Kathmandu', 4, 'Good quality and fair price. Appreciate the hygienic handling and proper cuts.'],
    ];
    for (const t of testimonials) {
      await client.query(
        `INSERT INTO testimonials (customer_name, location, rating, message, is_active)
         SELECT $1,$2,$3,$4,TRUE WHERE NOT EXISTS (SELECT 1 FROM testimonials WHERE customer_name=$1 AND message=$4)`,
        t
      );
    }

    await client.query(
      `INSERT INTO site_settings (key, value) VALUES
        ('business', $1::jsonb),
        ('delivery', $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()`,
      [
        JSON.stringify({
          name: 'Labung Agro & Cold Store',
          tagline: 'Fresh Pork Meat, Direct From Our Farm',
          phone: '+977-9800000000',
          whatsapp: '+977-9800000000',
          email: 'info@labungagro.com',
          address: 'Kathmandu, Nepal',
          hours: 'Sun-Fri: 7:00 AM - 7:00 PM',
          deliveryNote: 'Same-day delivery available in Kathmandu Valley for orders placed before 2:00 PM.',
        }),
        JSON.stringify({ minOrderKg: 0.5, freeDeliveryAbove: 3000, defaultCharge: 150 }),
      ]
    );

    // admin user
    const hash = await bcrypt.hash(env.admin.password, 10);
    const adminEmail = env.admin.email.toLowerCase();
    const existingAdmin = await client.query(
      'SELECT id FROM users WHERE email = $1 OR phone = $2 ORDER BY (email = $1) DESC LIMIT 1',
      [adminEmail, env.admin.phone]
    );
    if (existingAdmin.rowCount > 0) {
      await client.query(
        `UPDATE users SET name=$1, email=$2, phone=$3, password_hash=$4, role='admin', is_active=TRUE, updated_at=NOW()
         WHERE id=$5`,
        [env.admin.name, adminEmail, env.admin.phone, hash, existingAdmin.rows[0].id]
      );
    } else {
      await client.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1,$2,$3,$4,'admin')`,
        [env.admin.name, adminEmail, env.admin.phone, hash]
      );
    }

    await client.query('COMMIT');
    console.log('Seed complete.');
    console.log(`Admin login: ${adminEmail} / ${env.admin.password}`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });

