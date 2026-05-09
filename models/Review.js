const mongoose = require('mongoose');
const S = new mongoose.Schema({
  equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  reviewer:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rental:    { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
  rating:    { type: Number, required: true, min: 1, max: 5 },
  comment:   { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Review', S);
