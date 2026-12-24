import { Router } from 'express';
import { authRequired, requireRole } from '../middleware/auth.js';
import { listOrdersAdmin, updateOrderStatus, getDashboardStats, getSalesReport, listCustomers, listDeliveryAreas, upsertDeliveryArea, deleteDeliveryArea } from '../controllers/adminController.js';
import { listCategories, createCategory, updateCategory, deleteCategory, categorySchema } from '../controllers/categoryController.js';
import { createProduct, updateProduct, deleteProduct, createProductSchema, updateProductSchema } from '../controllers/productController.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authRequired, requireRole('admin'));

router.get('/stats', getDashboardStats);
router.get('/sales', getSalesReport);
router.get('/customers', listCustomers);

router.get('/orders', listOrdersAdmin);
router.patch('/orders/:id/status', updateOrderStatus);

router.post('/categories', validate(categorySchema), createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.post('/products', validate(createProductSchema), createProduct);
router.put('/products/:id', validate(updateProductSchema), updateProduct);
router.delete('/products/:id', deleteProduct);

router.get('/delivery-areas', listDeliveryAreas);
router.post('/delivery-areas', upsertDeliveryArea);
router.put('/delivery-areas/:id', upsertDeliveryArea);
router.delete('/delivery-areas/:id', deleteDeliveryArea);

export default router;

