import { Router } from 'express';
import {
  getAdminOverview,
  listUsers,
  addUser,
  updateUserStatus,
  listAllTransactions,
  updateTransactionDispute,
  exportTransactionsCsv,
  broadcastAdvisory,
  getSystemHealth,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', getAdminOverview);
router.get('/system/health', getSystemHealth);
router.get('/users', listUsers);
router.post('/users', addUser);
router.patch('/users/:userId', updateUserStatus);
router.get('/transactions/export', exportTransactionsCsv);
router.get('/transactions', listAllTransactions);
router.patch('/transactions/:txId/dispute', updateTransactionDispute);
router.post('/advisories', broadcastAdvisory);

export default router;
