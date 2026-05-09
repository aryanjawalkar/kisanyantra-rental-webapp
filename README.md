# 🌾 KisanYantra v3.0 — Farm Equipment Rental Platform

A complete full-stack farm equipment rental platform for Karnataka farmers.

## ✨ Features
- **30 Unique Farm Equipment** across 8 categories with illustrated SVG photos
- **7 MongoDB Collections** (users, categories, equipments, rentals, reviews, payments, notifications)
- **Rented Popup** — shows "Equipment rented till [date], try after [date]"
- **Cancel Rental** button on all active bookings
- **KisanYantra Logo** highlighted with green gradient branding
- **Photo Upload** — farmers/owners can upload real equipment photos
- **Razorpay Integration** — real payment gateway with UPI, cards, netbanking
- **Beautiful Frontend** — modern design with animations, dark hero, clean cards
- **Add Equipment** — logged-in users can list their own equipment with photo

## 📦 Collections (7+)

| # | Collection | Documents after seed |
|---|-----------|---------------------|
| 1 | **users** | 9 (admin + farmers + owners) |
| 2 | **categories** | 8 |
| 3 | **equipments** | 30 |
| 4 | **rentals** | 3 (sample) |
| 5 | **reviews** | 4 (sample) |
| 6 | **payments** | 3 (sample) |
| 7 | **notifications** | 5 (sample) |

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure .env (already set up for local MongoDB)
# Edit RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET with your own keys

# 3. Seed database
node seed.js

# 4. Start server
node server.js

# 5. Open browser
http://localhost:5000
```

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Farmer | farmer@demo.com | demo1234 |
| Owner | suresh@kisan.com | demo1234 |
| Owner | krishna@kisan.com | demo1234 |

## 📁 Project Structure

```
kisanyantra/
├── server.js              ← Express server (serves frontend + API)
├── seed.js                ← Seeds all 7 collections
├── .env                   ← MongoDB + Razorpay config
├── package.json
├── models/                ← 7 Mongoose models
│   ├── User.js
│   ├── Category.js
│   ├── Equipment.js       ← has rented_till field
│   ├── Rental.js          ← has cancel_reason field
│   ├── Review.js
│   ├── Payment.js
│   └── Notification.js
├── routes/                ← All API endpoints
│   ├── auth.js
│   ├── equipment.js       ← includes multer photo upload
│   ├── rentals.js         ← includes cancel endpoint
│   ├── categories.js
│   ├── payments.js        ← real Razorpay integration
│   └── reviews.js
├── middleware/
│   └── auth.js
└── frontend/
    ├── index.html         ← Complete SPA
    ├── images/            ← 30 SVG equipment images
    └── uploads/           ← User-uploaded photos (auto-created)
```

## 🔌 API Endpoints

- `POST /api/auth/register` — Register
- `POST /api/auth/login` — Login
- `GET /api/equipment` — List (filter, sort, paginate)
- `POST /api/equipment` — Create with photo upload (multipart)
- `POST /api/rentals` — Book (returns rented popup data if unavailable)
- `PUT /api/rentals/:id/cancel` — Cancel rental
- `POST /api/payments/create-order` — Create Razorpay order
- `POST /api/payments/verify` — Verify payment signature

## 🗄️ View MongoDB Collections

Open **MongoDB Compass** → `mongodb://localhost:27017` → `kisanyantra`

See `MONGODB_GUIDE.md` for detailed query examples.
