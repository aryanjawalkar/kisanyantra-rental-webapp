const mongoose = require('mongoose');
const S = new mongoose.Schema({
  equipment:     { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  renter:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  start_date:    { type: Date, required: true },
  end_date:      { type: Date, required: true },
  total_days:    { type: Number, required: true },
  daily_rate:    { type: Number, required: true },
  rental_amount: { type: Number, required: true },
  deposit:       { type: Number, default: 0 },
  total_amount:  { type: Number, required: true },
  status:        { type: String, enum: ['pending','confirmed','active','completed','cancelled','rejected'], default: 'pending' },
  payment_status:{ type: String, enum: ['pending','paid','refunded'], default: 'pending' },
  razorpay_order_id:   { type: String, default: '' },
  razorpay_payment_id: { type: String, default: '' },
  razorpay_signature:  { type: String, default: '' },
  cancel_reason: { type: String, default: '' },
  notes:         { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Rental', S);
