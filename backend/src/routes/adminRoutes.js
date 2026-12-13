import { Router } from 'express';
import {
  getAdminOverview,
  listUsers,
  addUser,
  updateUserStatus,
  listAllTransactions,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', listUsers);
router.post('/users', addUser);
router.patch('/users/:userId', updateUserStatus);
router.get('/transactions', listAllTransactions);

export default router;
