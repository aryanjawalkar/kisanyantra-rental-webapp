const router       = require('express').Router();
const Equipment    = require('../models/Equipment');
const Rental       = require('../models/Rental');
const Notification = require('../models/Notification');
const auth         = require('../middleware/auth');
const multer       = require('multer');
const path         = require('path');
const fs           = require('fs');

// Helper: release equipment whose rental period has ended
async function releaseExpiredRentals() {
  try {
    const now = new Date();
    const overdue = await Equipment.find({ is_available: false, rented_till: { $lte: now } });
    if (!overdue.length) return;
    const ids = overdue.map(e => e._id);
    await Equipment.updateMany({ _id: { $in: ids } }, { $set: { is_available: true, rented_till: null } });
    await Rental.updateMany(
      { equipment: { $in: ids }, status: { $in: ['pending', 'confirmed', 'active'] } },
      { $set: { status: 'completed' } }
    );
  } catch (_) {}
}

// ── Multer storage — saves to frontend/uploads/
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../frontend/uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = 'eq_' + Date.now() + '_' + Math.random().toString(36).slice(2) + ext;
    cb(null, name);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/;
    if (allowed.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files allowed'));
  }
});

// GET all equipment
router.get('/', async (req, res) => {
  try {
    await releaseExpiredRentals(); // auto-expire overdue rentals before listing
    const { category, district, search, available, sort, page = 1, limit = 12 } = req.query;
    const q = {};
    if (category)  q.category = category;
    if (available !== undefined && available !== '') q.is_available = available === 'true';
    if (district)  q['location.district'] = new RegExp(district, 'i');
    if (search)    q.$text = { $search: search };
    const sortObj = sort === 'low' ? { daily_rate: 1 } : sort === 'high' ? { daily_rate: -1 } : sort === 'rating' ? { rating: -1 } : { createdAt: -1 };
    const total     = await Equipment.countDocuments(q);
    const equipment = await Equipment.find(q)
      .populate('owner', 'name phone rating')
      .populate('category', 'name icon')
      .sort(sortObj).skip((+page - 1) * +limit).limit(+limit);
    res.json({ success: true, equipment, total, page: +page, pages: Math.ceil(total / +limit) });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET my equipment (owner)
router.get('/my', auth, async (req, res) => {
  try {
    const equipment = await Equipment.find({ owner: req.user._id })
      .populate('category', 'name icon').sort({ createdAt: -1 });
    res.json({ success: true, equipment });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// GET single equipment
router.get('/:id', async (req, res) => {
  try {
    await releaseExpiredRentals(); // auto-expire before showing single item
    const eq = await Equipment.findById(req.params.id)
      .populate('owner', 'name phone address rating')
      .populate('category', 'name icon description');
    if (!eq) return res.status(404).json({ success: false, message: 'Equipment not found' });
    res.json({ success: true, equipment: eq });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// POST create equipment WITH photo upload
router.post('/', auth, upload.single('photo'), async (req, res) => {
  try {
    const body = req.body;
    let image_url = body.image_url || '';
    // If file uploaded, use local path
    if (req.file) {
      image_url = '/uploads/' + req.file.filename;
    }
    const eq = await Equipment.create({
      owner:       req.user._id,
      category:    body.category,
      name:        body.name,
      description: body.description,
      daily_rate:  Number(body.daily_rate),
      deposit:     Number(body.deposit) || 0,
      condition:   body.condition || 'good',
      location: {
        village:  body.village  || '',
        district: body.district || '',
        state:    body.state    || 'Karnataka'
      },
      specs: {
        brand:      body.brand      || '',
        model:      body.model      || '',
        year:       body.year       ? Number(body.year) : undefined,
        horsepower: body.horsepower || '',
        fuel_type:  body.fuel_type  || ''
      },
      tags:      body.tags ? body.tags.split(',').map(t => t.trim()) : [],
      image_url
    });
    await eq.populate('category', 'name icon');

    // Notify the owner: equipment listed
    await Notification.create({
      user:    req.user._id,
      type:    'system',
      title:   '🚜 Equipment Listed!',
      message: `Your equipment "${eq.name}" has been successfully listed on KisanYantra and is now visible to farmers.`,
      link:    'myeq'
    });

    res.status(201).json({ success: true, equipment: eq });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// PUT update equipment WITH optional new photo
router.put('/:id', auth, upload.single('photo'), async (req, res) => {
  try {
    const eq = await Equipment.findById(req.params.id);
    if (!eq) return res.status(404).json({ success: false, message: 'Not found' });
    if (eq.owner.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized' });
    const body = req.body;
    const update = {
      name: body.name, description: body.description,
      daily_rate: Number(body.daily_rate), deposit: Number(body.deposit) || 0,
      condition: body.condition,
      'location.village': body.village, 'location.district': body.district,
      'specs.brand': body.brand, 'specs.model': body.model,
      'specs.year': body.year ? Number(body.year) : undefined,
      'specs.horsepower': body.horsepower, 'specs.fuel_type': body.fuel_type,
    };
    if (req.file) {
      // Delete old uploaded file if exists
      if (eq.image_url && eq.image_url.startsWith('/uploads/')) {
        const old = path.join(__dirname, '../frontend', eq.image_url);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      update.image_url = '/uploads/' + req.file.filename;
    }
    const updated = await Equipment.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('category', 'name icon');
    res.json({ success: true, equipment: updated });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// DELETE equipment
router.delete('/:id', auth, async (req, res) => {
  try {
    const eq = await Equipment.findById(req.params.id);
    if (!eq) return res.status(404).json({ success: false, message: 'Not found' });
    if (eq.owner.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized' });
    if (eq.image_url && eq.image_url.startsWith('/uploads/')) {
      const f = path.join(__dirname, '../frontend', eq.image_url);
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    await eq.deleteOne();
    res.json({ success: true, message: 'Equipment deleted' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
