require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const path     = require('path');
const Equipment = require('./models/Equipment');
const Rental    = require('./models/Rental');

// ── Auto-expire rentals whose end date has passed ─────────────────────────────
async function autoExpireRentals() {
  try {
    const now = new Date();
    // Find all equipment that is marked unavailable but rented_till is in the past
    const overdueEquipment = await Equipment.find({
      is_available: false,
      rented_till:  { $lte: now }
    });
    if (overdueEquipment.length === 0) return;

    const ids = overdueEquipment.map(e => e._id);

    // Reset equipment to available
    await Equipment.updateMany(
      { _id: { $in: ids } },
      { $set: { is_available: true, rented_till: null } }
    );

    // Mark associated active/pending/confirmed rentals as completed
    await Rental.updateMany(
      { equipment: { $in: ids }, status: { $in: ['pending', 'confirmed', 'active'] } },
      { $set: { status: 'completed' } }
    );

    console.log(`✅  Auto-expired ${overdueEquipment.length} rental(s) — equipment set to active`);
  } catch (err) {
    console.error('⚠️  Auto-expire job error:', err.message);
  }
}
// ─────────────────────────────────────────────────────────────────────────────

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));
// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'frontend/uploads')));

// MongoDB connect
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('✅  MongoDB connected → kisanyantra');
    // Force-create ALL 7 collections on startup so they appear in Compass
    const models = ['User','Category','Equipment','Rental','Review','Payment','Notification'];
    for (const m of models) {
      try { await mongoose.connection.createCollection(m.toLowerCase() + 's'); } catch(e) {}
    }
    console.log('📦  All 7 collections ensured');

    // Run auto-expiry once immediately on startup, then every hour
    await autoExpireRentals();
    setInterval(autoExpireRentals, 60 * 60 * 1000); // every 1 hour
  })
  .catch(err => { console.error('❌  MongoDB:', err.message); process.exit(1); });

// API Routes
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/equipment',  require('./routes/equipment'));
app.use('/api/rentals',    require('./routes/rentals'));
app.use('/api/payments',   require('./routes/payments'));
app.use('/api/reviews',       require('./routes/reviews'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check — shows all 7 collections
app.get('/api/health', async (req, res) => {
  const collections = await mongoose.connection.db.listCollections().toArray();
  res.json({
    success: true,
    status: 'KisanYantra v3.0 Running',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    collections: collections.map(c => c.name),
    version: '3.0.0'
  });
});

// SPA fallback
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api'))
    res.sendFile(path.join(__dirname, 'frontend/index.html'));
});

app.use((err, req, res, next) => res.status(500).json({ success: false, message: err.message }));

const PORT = process.env.PORT || 5000;
const { execSync } = require('child_process');

const server = app.listen(PORT, () => {
  console.log(`\n🌾  ════════════════════════════════`);
  console.log(`   KisanYantra v3.0 is LIVE!`);
  console.log(`🚀  http://localhost:${PORT}`);
  console.log(`🌾  ════════════════════════════════\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`⚠️  Port ${PORT} in use — killing existing process and retrying…`);
    try {
      // Find and kill the process holding the port (Windows)
      const result = execSync(`netstat -ano | findstr :${PORT}`).toString();
      const lines  = result.trim().split('\n');
      const pids   = [...new Set(lines.map(l => l.trim().split(/\s+/).pop()).filter(p => /^\d+$/.test(p)))];
      pids.forEach(pid => {
        try { execSync(`taskkill /PID ${pid} /F`); console.log(`✅  Killed PID ${pid}`); } catch(e) {}
      });
    } catch(e) {}
    setTimeout(() => {
      server.close();
      app.listen(PORT, () => {
        console.log(`\n🌾  ════════════════════════════════`);
        console.log(`   KisanYantra v3.0 is LIVE! (restarted)`);
        console.log(`🚀  http://localhost:${PORT}`);
        console.log(`🌾  ════════════════════════════════\n`);
      });
    }, 1500);
  } else {
    console.error('❌  Server error:', err.message);
    process.exit(1);
  }
});
