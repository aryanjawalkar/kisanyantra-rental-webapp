const mongoose = require('mongoose');
const S = new mongoose.Schema({
  rental:     { type: mongoose.Schema.Types.ObjectId, ref: 'Rental', required: true },
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:     { type: Number, required: true },
  currency:   { type: String, default: 'INR' },
  method:     { type: String, enum: ['razorpay','cash','upi','bank'], default: 'razorpay' },
  status:     { type: String, enum: ['pending','success','failed','refunded'], default: 'pending' },
  razorpay_order_id:   { type: String, default: '' },
  razorpay_payment_id: { type: String, default: '' },
  razorpay_signature:  { type: String, default: '' },
  notes:      { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Payment', S);
