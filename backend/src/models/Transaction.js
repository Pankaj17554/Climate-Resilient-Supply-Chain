import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    txId: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ['pos_order', 'quote_accepted', 'alert_supply', 'rescue_plan_b'],
      required: true,
    },
    sellerUserId: { type: String, required: true },
    sellerName: { type: String, required: true },
    buyerUserId: { type: String, required: true },
    buyerName: { type: String, required: true },
    itemName: { type: String, required: true },
    quantityKg: { type: Number, required: true },
    amountInr: { type: Number, required: true },
    status: {
      type: String,
      enum: ['completed', 'settled', 'flagged', 'escrow_held', 'disputed', 'refunded'],
      default: 'completed',
    },
    dispute: { type: mongoose.Schema.Types.Mixed, default: null },
    locationName: { type: String, default: '' },
    summary: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Transaction', transactionSchema);
