const router       = require('express').Router();
const Notification = require('../models/Notification');
const auth         = require('../middleware/auth');

// Get all notifications for logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 }).limit(30);
    const unread = await Notification.countDocuments({ user: req.user._id, is_read: false });
    res.json({ success: true, notifications, unread });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// Mark all as read
router.put('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, is_read: false }, { is_read: true });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// Mark single notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { is_read: true });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
