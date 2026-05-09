const router    = require('express').Router();
const Review    = require('../models/Review');
const Equipment = require('../models/Equipment');
const Notification = require('../models/Notification');
const auth      = require('../middleware/auth');

router.get('/equipment/:id', async (req, res) => {
  try {
    const reviews = await Review.find({ equipment: req.params.id })
      .populate('reviewer', 'name avatar').sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { equipment_id, rating, comment, rental_id } = req.body;
    const review = await Review.create({ equipment: equipment_id, reviewer: req.user._id, rental: rental_id, rating, comment });
    const reviews = await Review.find({ equipment: equipment_id });
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    const eq = await Equipment.findByIdAndUpdate(equipment_id, { rating: Math.round(avg * 10) / 10, total_reviews: reviews.length }, { new: true });

    // Notify the equipment owner that a review was submitted
    if (eq && eq.owner && eq.owner.toString() !== req.user._id.toString()) {
      await Notification.create({
        user:    eq.owner,
        type:    'review',
        title:   '⭐ New Review Received!',
        message: `${req.user.name} rated your equipment "${eq.name}" — ${rating}/5 stars. "${comment || 'No comment.'}"`,
        link:    'myeq'
      });
    }

    // Notify the reviewer that their review was submitted
    await Notification.create({
      user:    req.user._id,
      type:    'review',
      title:   '✅ Review Submitted!',
      message: `Your ${rating}-star review for "${eq?.name || 'equipment'}" has been saved. Thank you!`,
      link:    'bookings'
    });

    res.status(201).json({ success: true, review });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;

