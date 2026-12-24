import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, httpError } from '../utils/http.js';
import { slugify } from '../utils/format.js';

const base = {
  category_id: z.coerce.number().int().optional().nullable(),
  name: z.string().min(2).max(160),
  description: z.string().optional().nullable(),
  price_per_kg: z.coerce.number().positive(),
  stock_kg: z.coerce.number().min(0),
  min_order_kg: z.coerce.number().positive().optional(),
  unit_label: z.string().optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
  image_url: z.string().url().optional().nullable().or(z.literal('')),
};

export const createProductSchema = z.object({ body: z.object(base) });
export const updateProductSchema = z.object({ body: z.object(base).partial() });

export const listProducts = asyncHandler(async (req, res) => {
  const { category, search, minPrice, maxPrice, sort, featured, inStock, limit = '50', offset = '0', all } = req.query;
  const conditions = [];
  const params = [];
  const add = (sql, val) => { params.push(val); conditions.push(sql.replace('$n', `$${params.length}`)); };

  if (all !== 'true') conditions.push('p.is_active = TRUE');
  if (category) add('c.slug = $n', category);
  if (featured === 'true') conditions.push('p.is_featured = TRUE');
  if (inStock === 'true') conditions.push('p.stock_kg > 0');
  if (search) add("(p.name ILIKE $n OR p.description ILIKE $n)", `%${search}%`);
  if (minPrice) add('p.price_per_kg >= $n', Number(minPrice));
  if (maxPrice) add('p.price_per_kg <= $n', Number(maxPrice));

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const order = {
    'price-asc': 'p.price_per_kg ASC',
    'price-desc': 'p.price_per_kg DESC',
    'newest': 'p.created_at DESC',
    'name': 'p.name ASC',
  }[sort] || 'p.is_featured DESC, p.created_at DESC';

  params.push(Math.min(Number(limit) || 50, 100));
  params.push(Number(offset) || 0);

  const result = await query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY ${order}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const countParams = params.slice(0, -2);
  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where}`,
    countParams
  );

  res.json({ products: result.rows, total: countRes.rows[0].total });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const byId = /^\d+$/.test(idOrSlug);
  const result = await query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${byId ? 'p.id = $1' : 'p.slug = $1'} LIMIT 1`,
    [byId ? Number(idOrSlug) : idOrSlug]
  );
  if (result.rowCount === 0) throw httpError(404, 'Product not found');
  const images = await query(
    'SELECT id, image_url, sort_order FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC',
    [result.rows[0].id]
  );
  res.json({ product: { ...result.rows[0], images: images.rows } });
});

export const createProduct = asyncHandler(async (req, res) => {
  const b = req.validated.body;
  const slug = slugify(b.name);
  const result = await query(
    `INSERT INTO products (category_id, name, slug, description, price_per_kg, stock_kg, min_order_kg, unit_label, is_featured, is_active, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [b.category_id || null, b.name, slug, b.description || null, b.price_per_kg, b.stock_kg, b.min_order_kg ?? 0.5, b.unit_label || 'kg', b.is_featured ?? false, b.is_active ?? true, b.image_url || null]
  );
  res.status(201).json({ product: result.rows[0] });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const b = req.validated.body;
  const slug = b.name ? slugify(b.name) : null;
  const result = await query(
    `UPDATE products SET
      category_id = COALESCE($1, category_id),
      name = COALESCE($2, name),
      slug = COALESCE($3, slug),
      description = COALESCE($4, description),
      price_per_kg = COALESCE($5, price_per_kg),
      stock_kg = COALESCE($6, stock_kg),
      min_order_kg = COALESCE($7, min_order_kg),
      unit_label = COALESCE($8, unit_label),
      is_featured = COALESCE($9, is_featured),
      is_active = COALESCE($10, is_active),
      image_url = COALESCE($11, image_url),
      updated_at = NOW()
     WHERE id = $12 RETURNING *`,
    [b.category_id ?? null, b.name ?? null, slug, b.description ?? null, b.price_per_kg ?? null, b.stock_kg ?? null, b.min_order_kg ?? null, b.unit_label ?? null, b.is_featured ?? null, b.is_active ?? null, b.image_url === '' ? null : (b.image_url ?? null), id]
  );
  if (result.rowCount === 0) throw httpError(404, 'Product not found');
  res.json({ product: result.rows[0] });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) throw httpError(404, 'Product not found');
  res.json({ ok: true });
});

