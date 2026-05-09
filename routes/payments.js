const router       = require('express').Router();
const Razorpay     = require('razorpay');
const crypto       = require('crypto');
const Rental       = require('../models/Rental');
const Payment      = require('../models/Payment');
const Notification = require('../models/Notification');
const auth         = require('../middleware/auth');

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Step 1: Create Razorpay Order
router.post('/create-order', auth, async (req, res) => {
  try {
    const { rental_id } = req.body;
    const rental = await Rental.findById(rental_id).populate('equipment', 'name');
    if (!rental) return res.status(404).json({ success: false, message: 'Rental not found' });

    const options = {
      amount:   Math.round(rental.total_amount * 100), // paise
      currency: 'INR',
      receipt:  'receipt_' + rental_id,
      notes: {
        rental_id:      rental_id.toString(),
        equipment_name: rental.equipment?.name || '',
        renter_id:      req.user._id.toString()
      }
    };

    const order = await razorpay.orders.create(options);
    await Rental.findByIdAndUpdate(rental_id, { razorpay_order_id: order.id });
    res.json({ success: true, order, key_id: process.env.RAZORPAY_KEY_ID });
  } catch (e) {
    console.error('Razorpay create-order error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
});

// Step 2: Verify payment signature
router.post('/verify', auth, async (req, res) => {
  try {
    const { rental_id, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    // Verify signature
    const body      = razorpay_order_id + '|' + razorpay_payment_id;
    const expected  = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed — invalid signature' });
    }

    // Update rental
    const rental = await Rental.findByIdAndUpdate(rental_id, {
      payment_status:      'paid',
      status:              'confirmed',
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature
    }, { new: true });

    // Save payment record
    await Payment.create({
      rental:              rental_id,
      user:                req.user._id,
      amount:              rental.total_amount,
      currency:            'INR',
      method:              'razorpay',
      status:              'success',
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    });

    // Create notification for renter: payment success
    await Notification.create({
      user:    req.user._id,
      type:    'payment',
      title:   '🎉 Payment Successful!',
      message: `Your payment of ₹${rental.total_amount.toLocaleString('en-IN')} for the rental has been confirmed. Booking is now active.`,
      link:    'bookings'
    });

    // Notify the owner of the equipment about new rental payment
    if (rental.owner && rental.owner.toString() !== req.user._id.toString()) {
      await Notification.create({
        user:    rental.owner,
        type:    'payment',
        title:   '💰 Payment Received!',
        message: `A renter has paid ₹${rental.total_amount.toLocaleString('en-IN')} for your equipment rental.`,
        link:    'bookings'
      });
    }

    res.json({ success: true, rental });
  } catch (e) {
    console.error('Razorpay verify error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
});

// Razorpay webhook (optional — for auto-confirming from Razorpay dashboard)
router.post('/webhook', async (req, res) => {
  try {
    const secret    = process.env.RAZORPAY_KEY_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    const body      = JSON.stringify(req.body);
    const expected  = crypto.createHmac('sha256', secret).update(body).digest('hex');
    if (expected !== signature) return res.status(400).json({ success: false });

    const event = req.body;
    if (event.event === 'payment.captured') {
      const pid = event.payload.payment.entity.id;
      const oid = event.payload.payment.entity.order_id;
      await Rental.findOneAndUpdate(
        { razorpay_order_id: oid },
        { payment_status: 'paid', status: 'confirmed', razorpay_payment_id: pid }
      );
    }
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false }); }
});

module.exports = router;
