import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, httpError } from '../utils/http.js';
import { slugify } from '../utils/format.js';

export const categorySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    description: z.string().optional().nullable(),
    display_order: z.number().int().optional(),
    is_active: z.boolean().optional(),
  }),
});

export const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true';
  const where = includeInactive ? '' : 'WHERE is_active = TRUE';
  const result = await query(
    `SELECT c.*, COUNT(p.id)::int AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
     ${where}
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC`
  );
  res.json({ categories: result.rows });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, display_order, is_active } = req.validated.body;
  const slug = slugify(name);
  const result = await query(
    `INSERT INTO categories (name, slug, description, display_order, is_active)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [name, slug, description || null, display_order ?? 0, is_active ?? true]
  );
  res.status(201).json({ category: result.rows[0] });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, display_order, is_active } = req.body;
  const slug = name ? slugify(name) : null;
  const result = await query(
    `UPDATE categories SET
      name = COALESCE($1, name),
      slug = COALESCE($2, slug),
      description = COALESCE($3, description),
      display_order = COALESCE($4, display_order),
      is_active = COALESCE($5, is_active)
     WHERE id = $6 RETURNING *`,
    [name || null, slug, description ?? null, display_order ?? null, is_active ?? null, id]
  );
  if (result.rowCount === 0) throw httpError(404, 'Category not found');
  res.json({ category: result.rows[0] });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) throw httpError(404, 'Category not found');
  res.json({ ok: true });
});

