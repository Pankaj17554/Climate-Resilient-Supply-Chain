import { evaluateWithMlOrSim } from '../services/spoilageSimulator.js';

export async function evaluateBatch(req, res) {
  try {
    const payload = req.body || {};
    const result = await evaluateWithMlOrSim(payload);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Evaluation failed.' });
  }
}
