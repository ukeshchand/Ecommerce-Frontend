import { z } from 'zod';
import { pool, query } from '../config/db.js';
import { asyncHandler, httpError } from '../utils/http.js';
import { makeOrderNumber, toNumber } from '../utils/format.js';

const phoneRegex = /^(\+977)?9[78]\d{8}$/;

export const createOrderSchema = z.object({
  body: z.object({
    customer_name: z.string().min(2).max(120),
    phone: z.string().regex(phoneRegex, 'Invalid Nepali phone number'),
    email: z.string().email().optional().or(z.literal('')),
    delivery_address: z.string().min(5).max(500),
    delivery_area: z.string().min(2).max(120),
    delivery_notes: z.string().max(500).optional().or(z.literal('')),
    preferred_delivery_at: z.string().optional().or(z.literal('')),
    payment_method: z.enum(['Cash on Delivery', 'eSewa', 'Khalti', 'Bank Transfer']).default('Cash on Delivery'),
    coupon_code: z.string().max(40).optional().or(z.literal('')),
    items: z.array(z.object({
      product_id: z.coerce.number().int().positive(),
      quantity_kg: z.coerce.number().positive(),
    })).min(1),
  }),
});

async function resolveDeliveryCharge(areaName) {
  const r = await query('SELECT delivery_charge FROM delivery_areas WHERE LOWER(name)=LOWER($1) AND is_active=TRUE LIMIT 1', [areaName]);
  if (r.rowCount > 0) return toNumber(r.rows[0].delivery_charge);
  return 150; // default Kathmandu delivery
}

async function resolveCoupon(code, subtotal) {
  if (!code) return { discount: 0, coupon: null };
  const r = await query('SELECT * FROM coupons WHERE UPPER(code)=UPPER($1) AND is_active=TRUE LIMIT 1', [code]);
  if (r.rowCount === 0) throw httpError(400, 'Invalid coupon code');
  const c = r.rows[0];
  const now = new Date();
  if (c.active_from && now < new Date(c.active_from)) throw httpError(400, 'Coupon is not active yet');
  if (c.active_until && now > new Date(c.active_until)) throw httpError(400, 'Coupon has expired');
  if (c.usage_limit && c.used_count >= c.usage_limit) throw httpError(400, 'Coupon usage limit reached');
  if (subtotal < toNumber(c.min_order_amount)) throw httpError(400, `Minimum order for this coupon is Rs. ${c.min_order_amount}`);
  let discount = c.type === 'percent' ? (subtotal * toNumber(c.value)) / 100 : toNumber(c.value);
  if (c.max_discount) discount = Math.min(discount, toNumber(c.max_discount));
  discount = Math.min(discount, subtotal);
  return { discount, coupon: c };
}

export const createOrder = asyncHandler(async (req, res) => {
  const b = req.validated.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // fetch products
    const ids = b.items.map((i) => i.product_id);
    const prodRes = await client.query(
      `SELECT id, name, price_per_kg, stock_kg, min_order_kg, is_active FROM products WHERE id = ANY($1::int[]) FOR UPDATE`,
      [ids]
    );
    const map = new Map(prodRes.rows.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems = [];
    for (const item of b.items) {
      const p = map.get(item.product_id);
      if (!p || !p.is_active) throw httpError(400, `Product unavailable (ID ${item.product_id})`);
      const qty = toNumber(item.quantity_kg);
      const min = toNumber(p.min_order_kg || 0.5);
      if (qty < min) throw httpError(400, `${p.name}: minimum order is ${min} kg`);
      if (qty > toNumber(p.stock_kg)) throw httpError(400, `${p.name}: only ${p.stock_kg} kg in stock`);
      const unit = toNumber(p.price_per_kg);
      const line = +(unit * qty).toFixed(2);
      subtotal += line;
      orderItems.push({ product_id: p.id, product_name: p.name, unit_price: unit, quantity_kg: qty, line_total: line, nextStock: toNumber(p.stock_kg) - qty });
    }

    const deliveryCharge = await resolveDeliveryCharge(b.delivery_area);
    const { discount, coupon } = await resolveCoupon(b.coupon_code, subtotal);
    const total = +(subtotal + deliveryCharge - discount).toFixed(2);
    const orderNumber = makeOrderNumber();
    const userId = req.user?.id || null;
    const paymentStatus = b.payment_method === 'Cash on Delivery' ? 'Pending' : 'Pending';

    const orderRes = await client.query(
      `INSERT INTO orders (order_number, user_id, customer_name, phone, email, delivery_address, delivery_area, delivery_notes, preferred_delivery_at, payment_method, payment_status, subtotal, delivery_charge, discount_amount, total, coupon_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [orderNumber, userId, b.customer_name, b.phone, b.email || null, b.delivery_address, b.delivery_area, b.delivery_notes || null, b.preferred_delivery_at || null, b.payment_method, paymentStatus, subtotal, deliveryCharge, discount, total, coupon?.code || null]
    );
    const order = orderRes.rows[0];

    for (const it of orderItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity_kg, line_total)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, it.product_id, it.product_name, it.unit_price, it.quantity_kg, it.line_total]
      );
      await client.query(`UPDATE products SET stock_kg = $1, updated_at = NOW() WHERE id = $2`, [it.nextStock, it.product_id]);
    }

    await client.query(
      `INSERT INTO payments (order_id, method, status, amount) VALUES ($1,$2,$3,$4)`,
      [order.id, b.payment_method, paymentStatus, total]
    );

    if (coupon) {
      await client.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [coupon.id]);
    }

    await client.query('COMMIT');
    const itemsRes = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
    res.status(201).json({ order: { ...order, items: itemsRes.rows } });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json({ orders: result.rows });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM orders WHERE id = $1', [id]);
  if (result.rowCount === 0) throw httpError(404, 'Order not found');
  const order = result.rows[0];
  const isOwner = req.user && order.user_id === req.user.id;
  const isAdmin = req.user && req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw httpError(403, 'Forbidden');
  const items = await query('SELECT * FROM order_items WHERE order_id = $1', [id]);
  res.json({ order: { ...order, items: items.rows } });
});

export const trackOrder = asyncHandler(async (req, res) => {
  const { orderNumber, phone } = req.query;
  if (!orderNumber || !phone) throw httpError(400, 'orderNumber and phone are required');
  const result = await query(
    `SELECT id, order_number, status, payment_method, payment_status, total, created_at, delivery_area
     FROM orders WHERE order_number = $1 AND phone = $2 LIMIT 1`,
    [orderNumber, phone]
  );
  if (result.rowCount === 0) throw httpError(404, 'Order not found');
  const items = await query('SELECT product_name, quantity_kg, line_total FROM order_items WHERE order_id = $1', [result.rows[0].id]);
  res.json({ order: { ...result.rows[0], items: items.rows } });
});

