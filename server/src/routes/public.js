import { Router } from 'express';
import { query } from '../config/db.js';
import { asyncHandler } from '../utils/http.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/delivery-areas', asyncHandler(async (_req, res) => {
  const r = await query('SELECT id, name, delivery_charge FROM delivery_areas WHERE is_active=TRUE ORDER BY name ASC');
  res.json({ areas: r.rows });
}));

router.post('/contact', asyncHandler(async (req, res) => {
  const { name, phone, email, subject, message } = req.body || {};
  if (!name || !message) return res.status(400).json({ message: 'Name and message are required' });
  await query(
    `INSERT INTO contact_messages (name, phone, email, subject, message) VALUES ($1,$2,$3,$4,$5)`,
    [name, phone || null, email || null, subject || null, message]
  );
  res.status(201).json({ ok: true, message: 'Message received. We will contact you soon.' });
}));

router.get('/testimonials', asyncHandler(async (_req, res) => {
  const r = await query('SELECT id, customer_name, location, rating, message FROM testimonials WHERE is_active=TRUE ORDER BY created_at DESC LIMIT 12');
  res.json({ testimonials: r.rows });
}));

router.get('/settings', asyncHandler(async (_req, res) => {
  const r = await query('SELECT key, value FROM site_settings');
  const settings = {};
  for (const row of r.rows) settings[row.key] = row.value;
  res.json({ settings });
}));

export default router;

