const router   = require('express').Router();
const Category = require('../models/Category');
const auth     = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const cats = await Category.find({ is_active: true }).sort({ name: 1 });
    res.json({ success: true, categories: cats });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const cat = await Category.create(req.body);
    res.status(201).json({ success: true, category: cat });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
