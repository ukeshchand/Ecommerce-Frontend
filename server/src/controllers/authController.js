import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, httpError } from '../utils/http.js';
import { signToken } from '../middleware/auth.js';
import { env } from '../config/env.js';

const phoneRegex = /^(\+977)?9[78]\d{8}$/;

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email().optional().or(z.literal('')),
    phone: z.string().regex(phoneRegex, 'Invalid Nepali phone number'),
    password: z.string().min(6).max(100),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    identifier: z.string().min(3), // email or phone
    password: z.string().min(1),
  }),
});

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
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
    account: publicUser(user),
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.validated.body;
  const normalizedEmail = email ? email.toLowerCase() : null;

  const existing = await query(
    'SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND email = $2)',
    [phone, normalizedEmail]
  );
  if (existing.rowCount > 0) throw httpError(409, 'An account with this phone or email already exists');

  const hash = await bcrypt.hash(password, 10);
  const result = await query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1,$2,$3,$4,'customer') RETURNING *`,
    [name, normalizedEmail, phone, hash]
  );
  const user = result.rows[0];
  res.status(201).json({ success: true, message: 'Registered', data: session(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.validated.body;
  const lookup = identifier.includes('@') ? identifier.toLowerCase() : identifier;
  const result = await query(
    "SELECT * FROM users WHERE (email = $1 OR phone = $1) AND role = 'customer' LIMIT 1",
    [lookup]
  );
  const user = result.rows[0];
  if (!user) throw httpError(401, 'Invalid credentials', undefined, 'INVALID_CREDENTIALS');
  if (!user.is_active) throw httpError(403, 'Account is disabled', undefined, 'ACCOUNT_DISABLED');
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw httpError(401, 'Invalid credentials', undefined, 'INVALID_CREDENTIALS');
  res.json({ success: true, message: 'Logged in', data: session(user) });
});

export const me = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const user = result.rows[0];
  if (!user) throw httpError(404, 'User not found', undefined, 'NOT_FOUND');
  res.json({ success: true, data: publicUser(user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;
  const normalizedEmail = email ? String(email).toLowerCase() : null;
  const result = await query(
    `UPDATE users SET name = COALESCE($1, name), email = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [name || null, normalizedEmail, req.user.id]
  );
  res.json({ success: true, message: 'Profile updated', data: publicUser(result.rows[0]) });
});

