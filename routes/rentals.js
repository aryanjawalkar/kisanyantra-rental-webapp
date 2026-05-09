const router       = require('express').Router();
const Rental       = require('../models/Rental');
const Equipment    = require('../models/Equipment');
const Notification = require('../models/Notification');
const auth         = require('../middleware/auth');

// Create rental
router.post('/', auth, async (req, res) => {
  try {
    const { equipment_id, start_date, end_date, notes } = req.body;
    const eq = await Equipment.findById(equipment_id);
    if (!eq) return res.status(404).json({ success: false, message: 'Equipment not found' });
    if (!eq.is_available) {
      // Return rented_till so frontend can show popup
      return res.status(400).json({
        success: false,
        message: 'Equipment is currently rented',
        rented_till: eq.rented_till,
        is_rented: true
      });
    }
    const s = new Date(start_date), e = new Date(end_date);
    const total_days = Math.ceil((e - s) / 86400000);
    if (total_days < 1) return res.status(400).json({ success: false, message: 'Invalid date range' });
    const rental_amount = total_days * eq.daily_rate;
    const rental = await Rental.create({
      equipment: equipment_id, renter: req.user._id, owner: eq.owner,
      start_date, end_date, total_days, daily_rate: eq.daily_rate,
      rental_amount, deposit: eq.deposit || 0,
      total_amount: rental_amount + (eq.deposit || 0), notes: notes || ''
    });
    // Mark equipment as unavailable with rented_till
    await Equipment.findByIdAndUpdate(equipment_id, { is_available: false, rented_till: end_date });
    await rental.populate([
      { path: 'equipment', select: 'name daily_rate location image_url' },
      { path: 'renter', select: 'name phone' },
      { path: 'owner', select: 'name phone' }
    ]);

    // Notify renter: booking created
    await Notification.create({
      user:    req.user._id,
      type:    'rental_request',
      title:   '📦 Rental Request Sent!',
      message: `Your rental request for "${rental.equipment?.name}" from ${new Date(start_date).toLocaleDateString('en-IN',{day:'numeric',month:'short'})} to ${new Date(end_date).toLocaleDateString('en-IN',{day:'numeric',month:'short'})} has been placed. Waiting for owner confirmation.`,
      link:    'bookings'
    });

    // Notify owner: new rental request received
    if (eq.owner && eq.owner.toString() !== req.user._id.toString()) {
      await Notification.create({
        user:    eq.owner,
        type:    'rental_request',
        title:   '🔔 New Rental Request!',
        message: `${rental.renter?.name} wants to rent your "${rental.equipment?.name}" for ${total_days} day(s). Please confirm or reject.`,
        link:    'bookings'
      });
    }

    res.status(201).json({ success: true, rental });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// My bookings (as renter)
router.get('/my/bookings', auth, async (req, res) => {
  try {
    const rentals = await Rental.find({ renter: req.user._id })
      .populate('equipment', 'name daily_rate location image_url')
      .populate('owner', 'name phone address').sort({ createdAt: -1 });
    res.json({ success: true, rentals });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// My requests (as owner)
router.get('/my/requests', auth, async (req, res) => {
  try {
    const rentals = await Rental.find({ owner: req.user._id })
      .populate('equipment', 'name daily_rate location image_url')
      .populate('renter', 'name phone address').sort({ createdAt: -1 });
    res.json({ success: true, rentals });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// Get single rental
router.get('/:id', auth, async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id)
      .populate('equipment').populate('renter', 'name phone').populate('owner', 'name phone');
    if (!rental) return res.status(404).json({ success: false, message: 'Rental not found' });
    res.json({ success: true, rental });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// Update status (confirm/cancel/complete)
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status, cancel_reason } = req.body;
    const rental = await Rental.findById(req.params.id);
    if (!rental) return res.status(404).json({ success: false, message: 'Not found' });
    const isOwner  = rental.owner.toString()  === req.user._id.toString();
    const isRenter = rental.renter.toString() === req.user._id.toString();
    if (!isOwner && !isRenter) return res.status(403).json({ success: false, message: 'Not authorized' });
    rental.status = status;
    if (cancel_reason) rental.cancel_reason = cancel_reason;
    if (['completed','cancelled','rejected'].includes(status)) {
      await Equipment.findByIdAndUpdate(rental.equipment, { is_available: true, rented_till: null });
    }
    if (status === 'completed') {
      await Equipment.findByIdAndUpdate(rental.equipment, { $inc: { total_rentals: 1 } });
    }
    await rental.save();
    res.json({ success: true, rental });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// Cancel rental (renter can cancel)
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const { cancel_reason } = req.body;
    const rental = await Rental.findById(req.params.id);
    if (!rental) return res.status(404).json({ success: false, message: 'Not found' });
    const isRenter = rental.renter.toString() === req.user._id.toString();
    const isOwner  = rental.owner.toString()  === req.user._id.toString();
    if (!isRenter && !isOwner) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (['completed','cancelled','rejected'].includes(rental.status))
      return res.status(400).json({ success: false, message: 'Cannot cancel this rental' });
    rental.status = 'cancelled';
    rental.cancel_reason = cancel_reason || 'Cancelled by user';
    await rental.save();
    await Equipment.findByIdAndUpdate(rental.equipment, { is_available: true, rented_till: null });
    res.json({ success: true, rental, message: 'Rental cancelled successfully' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
