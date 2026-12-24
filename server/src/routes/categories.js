import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { listCategories, createCategory, updateCategory, deleteCategory, categorySchema } from '../controllers/categoryController.js';

const router = Router();

router.get('/', listCategories);
router.post('/', authRequired, requireRole('admin'), validate(categorySchema), createCategory);
router.put('/:id', authRequired, requireRole('admin'), updateCategory);
router.delete('/:id', authRequired, requireRole('admin'), deleteCategory);

export default router;

