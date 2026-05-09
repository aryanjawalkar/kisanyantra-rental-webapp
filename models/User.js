const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const S = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone:    { type: String, required: true },
  role:     { type: String, enum: ['farmer','owner','admin'], default: 'farmer' },
  address:  { village: String, district: String, state: String },
  avatar:   { type: String, default: '' },
  rating:   { type: Number, default: 0 },
  total_reviews: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true }
}, { timestamps: true });
S.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
S.methods.matchPassword = function(p) { return bcrypt.compare(p, this.password); };
module.exports = mongoose.model('User', S);
