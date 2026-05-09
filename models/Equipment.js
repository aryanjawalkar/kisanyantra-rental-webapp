const mongoose = require('mongoose');
const S = new mongoose.Schema({
  owner:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category:     { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name:         { type: String, required: true },
  description:  { type: String, required: true },
  daily_rate:   { type: Number, required: true, min: 0 },
  deposit:      { type: Number, default: 0 },
  location:     { village: String, district: String, state: String },
  is_available: { type: Boolean, default: true },
  rented_till:  { type: Date, default: null },
  condition:    { type: String, enum: ['excellent','good','fair'], default: 'good' },
  specs:        { brand: String, model: String, year: Number, horsepower: String, fuel_type: String },
  image_url:    { type: String, default: '' },
  rating:       { type: Number, default: 0 },
  total_reviews:{ type: Number, default: 0 },
  total_rentals:{ type: Number, default: 0 },
  tags:         [{ type: String }]
}, { timestamps: true });
S.index({ name: 'text', description: 'text' });
module.exports = mongoose.model('Equipment', S);
