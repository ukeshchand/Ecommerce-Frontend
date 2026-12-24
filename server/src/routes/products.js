import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { listProducts, getProduct, createProduct, updateProduct, deleteProduct, createProductSchema, updateProductSchema } from '../controllers/productController.js';

const router = Router();

router.get('/', listProducts);
router.get('/:idOrSlug', getProduct);
router.post('/', authRequired, requireRole('admin'), validate(createProductSchema), createProduct);
router.put('/:id', authRequired, requireRole('admin'), validate(updateProductSchema), updateProduct);
router.delete('/:id', authRequired, requireRole('admin'), deleteProduct);

export default router;

