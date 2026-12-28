import { Router } from 'express';
import { evaluateBatch } from '../controllers/spoilageController.js';
import {
  listBatches,
  createBatch,
  updateBatch,
  rescueBatch,
  deleteBatch,
  ingestTelemetry,
  getBatchPassport,
  scanBatchGrade,
  getArbitrageComparison,
} from '../controllers/batchController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/evaluate', evaluateBatch);
router.post('/vision/grade-scan', scanBatchGrade);

router.get('/batches/arbitrage', getArbitrageComparison);
router.get('/batches', listBatches);
router.post('/batches', requireAuth, requireRole('farmer', 'admin'), createBatch);
router.get('/batches/:id/passport', getBatchPassport);
router.post('/batches/:id/telemetry', requireAuth, requireRole('farmer', 'admin'), ingestTelemetry);
router.patch('/batches/:id', requireAuth, requireRole('farmer', 'admin'), updateBatch);
router.post('/batches/:id/rescue', requireAuth, requireRole('farmer', 'admin'), rescueBatch);
router.delete('/batches/:id', requireAuth, requireRole('farmer', 'admin'), deleteBatch);

export default router;
