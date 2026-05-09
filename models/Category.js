const mongoose = require('mongoose');
const S = new mongoose.Schema({
  name:        { type: String, required: true, unique: true },
  icon:        { type: String, default: '🌾' },
  description: { type: String, default: '' },
  image_url:   { type: String, default: '' },
  is_active:   { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Category', S);
