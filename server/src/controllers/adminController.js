import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, httpError } from '../utils/http.js';

export const listOrdersAdmin = asyncHandler(async (req, res) => {
  const { status, from, to, limit = '100', offset = '0' } = req.query;
  const conditions = [];
  const params = [];
  const add = (sql, val) => { params.push(val); conditions.push(sql.replace('$n', `$${params.length}`)); };
  if (status) add('status = $n', status);
  if (from) add('created_at >= $n', from);
  if (to) add('created_at <= $n', to);
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(Math.min(Number(limit) || 100, 200));
  params.push(Number(offset) || 0);
  const result = await query(
    `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const count = await query(`SELECT COUNT(*)::int AS total FROM orders ${where}`, params.slice(0, -2));
  res.json({ orders: result.rows, total: count.rows[0].total });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, payment_status } = req.body;
  const allowed = ['Pending','Confirmed','Processing','Out for Delivery','Delivered','Cancelled'];
  if (status && !allowed.includes(status)) throw httpError(400, 'Invalid status');
  const result = await query(
    `UPDATE orders SET status = COALESCE($1, status), payment_status = COALESCE($2, payment_status), updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [status || null, payment_status || null, id]
  );
  if (result.rowCount === 0) throw httpError(404, 'Order not found');
  res.json({ order: result.rows[0] });
});

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [totals, recentOrders, lowStock, topProducts, monthly] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::int FROM orders) AS total_orders,
        (SELECT COUNT(*)::int FROM users WHERE role='customer') AS total_customers,
        (SELECT COUNT(*)::int FROM products WHERE is_active=TRUE) AS total_products,
        (SELECT COALESCE(SUM(total),0)::numeric(12,2) FROM orders WHERE status != 'Cancelled') AS total_revenue,
        (SELECT COALESCE(SUM(total),0)::numeric(12,2) FROM orders WHERE status != 'Cancelled' AND created_at::date = (NOW() AT TIME ZONE 'Asia/Kathmandu')::date) AS today_sales,
        (SELECT COUNT(*)::int FROM orders WHERE status = 'Pending') AS pending_orders
    `),
    query(`SELECT id, order_number, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 8`),
    query(`SELECT id, name, stock_kg, min_order_kg FROM products WHERE is_active=TRUE AND stock_kg <= 5 ORDER BY stock_kg ASC LIMIT 8`),
    query(`
      SELECT p.name, COALESCE(SUM(oi.quantity_kg),0)::numeric(10,2) AS total_kg, COALESCE(SUM(oi.line_total),0)::numeric(12,2) AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id AND o.status != 'Cancelled'
      JOIN products p ON p.id = oi.product_id
      GROUP BY p.id, p.name
      ORDER BY revenue DESC
      LIMIT 5
    `),
    query(`
      SELECT to_char(date_trunc('month', created_at AT TIME ZONE 'Asia/Kathmandu'), 'YYYY-MM') AS month,
             COALESCE(SUM(total),0)::numeric(12,2) AS revenue,
             COUNT(*)::int AS orders
      FROM orders WHERE status != 'Cancelled'
      GROUP BY 1 ORDER BY 1 DESC LIMIT 6
    `),
  ]);

  res.json({
    stats: totals.rows[0],
    recentOrders: recentOrders.rows,
    lowStock: lowStock.rows,
    topProducts: topProducts.rows,
    monthlySales: monthly.rows.reverse(),
  });
});

export const getSalesReport = asyncHandler(async (req, res) => {
  const { period = 'daily' } = req.query;
  const fmt = { daily: 'YYYY-MM-DD', weekly: 'IYYY-IW', monthly: 'YYYY-MM' }[period] || 'YYYY-MM-DD';
  const result = await query(
    `SELECT to_char(created_at AT TIME ZONE 'Asia/Kathmandu', $1) AS period,
            COUNT(*)::int AS orders,
            COALESCE(SUM(total),0)::numeric(12,2) AS revenue
     FROM orders WHERE status != 'Cancelled'
     GROUP BY 1 ORDER BY 1 DESC LIMIT 30`,
    [fmt]
  );
  res.json({ period, rows: result.rows.reverse() });
});

export const listCustomers = asyncHandler(async (_req, res) => {
  const result = await query(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at,
            COUNT(o.id)::int AS order_count,
            COALESCE(SUM(o.total),0)::numeric(12,2) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id AND o.status != 'Cancelled'
     WHERE u.role = 'customer'
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
  res.json({ customers: result.rows });
});

export const listDeliveryAreas = asyncHandler(async (_req, res) => {
  const result = await query('SELECT * FROM delivery_areas ORDER BY name ASC');
  res.json({ areas: result.rows });
});

export const upsertDeliveryArea = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, delivery_charge, is_active } = req.body;
  if (id) {
    const r = await query(
      `UPDATE delivery_areas SET name=COALESCE($1,name), delivery_charge=COALESCE($2,delivery_charge), is_active=COALESCE($3,is_active) WHERE id=$4 RETURNING *`,
      [name || null, delivery_charge ?? null, is_active ?? null, id]
    );
    if (r.rowCount === 0) throw httpError(404, 'Area not found');
    return res.json({ area: r.rows[0] });
  }
  const r = await query(
    `INSERT INTO delivery_areas (name, delivery_charge, is_active) VALUES ($1,$2,$3) RETURNING *`,
    [name, delivery_charge ?? 0, is_active ?? true]
  );
  res.status(201).json({ area: r.rows[0] });
});

export const deleteDeliveryArea = asyncHandler(async (req, res) => {
  const r = await query('DELETE FROM delivery_areas WHERE id=$1 RETURNING id', [req.params.id]);
  if (r.rowCount === 0) throw httpError(404, 'Area not found');
  res.json({ ok: true });
});

