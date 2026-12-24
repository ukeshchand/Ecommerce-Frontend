import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authRequired, optionalAuth } from '../middleware/auth.js';
import { createOrder, getMyOrders, getOrderById, trackOrder, createOrderSchema } from '../controllers/orderController.js';

const router = Router();

router.post('/', optionalAuth, validate(createOrderSchema), createOrder);
router.get('/my', authRequired, getMyOrders);
router.get('/track', trackOrder);
router.get('/:id', authRequired, getOrderById);

export default router;

