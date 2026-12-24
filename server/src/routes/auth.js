import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authRequired } from '../middleware/auth.js';
import { register, login, me, updateProfile, registerSchema, loginSchema } from '../controllers/authController.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authRequired, me);
router.patch('/me', authRequired, updateProfile);

export default router;

