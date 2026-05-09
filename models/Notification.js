const mongoose = require('mongoose');
const S = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:    { type: String, enum: ['rental_request','rental_confirmed','rental_cancelled','payment','review','system'], default: 'system' },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  link:    { type: String, default: '' },
  is_read: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('Notification', S);
