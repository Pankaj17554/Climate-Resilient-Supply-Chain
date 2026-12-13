import { Router } from 'express';
import {
  listAlerts,
  createAlert,
  supplyAlert,
  listQuotes,
  createQuote,
  respondQuote,
  listOrders,
  createPosOrder,
  listMyTransactions,
} from '../controllers/marketplaceController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/alerts', requireAuth, listAlerts);
router.post('/alerts', requireAuth, requireRole('buyer', 'admin'), createAlert);
router.post('/alerts/:id/supply', requireAuth, requireRole('farmer', 'admin'), supplyAlert);

router.get('/quotes', requireAuth, listQuotes);
router.post('/quotes', requireAuth, requireRole('farmer', 'buyer', 'admin'), createQuote);
router.patch('/quotes/:id', requireAuth, requireRole('buyer', 'farmer', 'admin'), respondQuote);

router.get('/orders', requireAuth, listOrders);
router.post('/orders', requireAuth, requireRole('buyer', 'admin'), createPosOrder);

router.get('/transactions/my', requireAuth, listMyTransactions);

export default router;
