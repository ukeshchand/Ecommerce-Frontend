import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { login, loginSchema, me, updateMe, changePassword, logout } from '../controllers/adminAuthController.js';

const router = Router();

router.post('/login', validate(loginSchema), login);
router.get('/me', authRequired, requireRole('admin'), me);
router.patch('/me', authRequired, requireRole('admin'), updateMe);
router.post('/change-password', authRequired, requireRole('admin'), changePassword);
router.post('/logout', authRequired, logout);

export default router;
