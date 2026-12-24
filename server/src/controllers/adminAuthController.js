import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { asyncHandler, httpError } from '../utils/http.js';
import { signToken } from '../middleware/auth.js';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

function publicAccount(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    isActive: u.is_active,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
}

function session(user) {
  return {
    token: signToken(user),
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
    account: publicAccount(user),
  };
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const result = await query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email.trim().toLowerCase()]);
  const user = result.rows[0];
  if (!user || user.role !== 'admin') throw httpError(401, 'Invalid credentials', undefined, 'INVALID_CREDENTIALS');
  if (!user.is_active) throw httpError(403, 'Account is disabled', undefined, 'ACCOUNT_DISABLED');
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw httpError(401, 'Invalid credentials', undefined, 'INVALID_CREDENTIALS');
  res.json({ success: true, message: 'Logged in', data: session(user) });
});

export const me = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const user = result.rows[0];
  if (!user || user.role !== 'admin') throw httpError(401, 'Invalid or expired token', undefined, 'INVALID_TOKEN');
  if (!user.is_active) throw httpError(403, 'Account is disabled', undefined, 'ACCOUNT_DISABLED');
  res.json({ success: true, data: publicAccount(user) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, email } = req.body || {};
  const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
  const result = await query(
    `UPDATE users SET name = COALESCE($1, name), email = COALESCE($2, email), updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [name ? String(name).trim() : null, normalizedEmail, req.user.id]
  );
  if (result.rowCount === 0) throw httpError(401, 'Invalid or expired token', undefined, 'INVALID_TOKEN');
  res.json({ success: true, message: 'Profile updated', data: publicAccount(result.rows[0]) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, password } = req.body || {};
  const result = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const user = result.rows[0];
  if (!user) throw httpError(401, 'Invalid or expired token', undefined, 'INVALID_TOKEN');
  const ok = await bcrypt.compare(String(currentPassword || ''), user.password_hash);
  if (!ok) throw httpError(400, 'Current password is incorrect', undefined, 'INVALID_PASSWORD');
  const hash = await bcrypt.hash(String(password || ''), 10);
  const updated = await query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [hash, user.id]
  );
  res.json({ success: true, message: 'Password changed', data: session(updated.rows[0]) });
});

export const logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Logged out' });
});
