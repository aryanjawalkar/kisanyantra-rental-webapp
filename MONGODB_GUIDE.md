# 📊 KisanYantra — MongoDB Collections Guide
## How to View All Collections & Data

---

## METHOD 1 — MongoDB Compass (Easiest, Recommended for Beginners)

### Step 1: Download MongoDB Compass
👉 https://www.mongodb.com/try/download/compass

### Step 2: Connect
1. Open MongoDB Compass
2. In the connection bar, paste:
   ```
   mongodb://localhost:27017
   ```
3. Click **Connect**

### Step 3: See Your Collections
1. In the left sidebar, click **kisanyantra** database
2. You will see all 7 collections:
   - 👤 **users** — All farmer and owner accounts
   - 🏷️ **categories** — 8 equipment categories
   - 🚜 **equipments** — 30 farm equipment with photos
   - 📅 **rentals** — All booking records
   - ⭐ **reviews** — Equipment ratings
   - 💳 **payments** — Razorpay payment records
   - 🔔 **notifications** — System notifications

3. Click any collection → Click **Documents** tab → See all records

### Step 4: Filter Documents
- Click on a collection (e.g. **equipments**)
- In the filter bar, type:
  ```json
  { "is_available": true }
  ```
  → Shows only available equipment

  ```json
  { "is_available": false }
  ```
  → Shows currently rented equipment

  ```json
  { "daily_rate": { "$lte": 1000 } }
  ```
  → Equipment under ₹1000/day

---

## METHOD 2 — MongoDB Shell (Command Line)

### Open Terminal and type:
```bash
mongosh
```

### Switch to KisanYantra database:
```js
use kisanyantra
```

### Show all collections:
```js
show collections
```

---

## 🔍 USEFUL QUERIES FOR EACH COLLECTION

### 👤 USERS — See all users
```js
db.users.find().pretty()
```
See only farmers:
```js
db.users.find({ role: "farmer" }).pretty()
```
See only owners:
```js
db.users.find({ role: "owner" }).pretty()
```
Count total users:
```js
db.users.countDocuments()
```

---

### 🚜 EQUIPMENTS — See all 30 equipment
```js
db.equipments.find().pretty()
```
See only available equipment:
```js
db.equipments.find({ is_available: true }).pretty()
```
See currently rented equipment:
```js
db.equipments.find({ is_available: false }).pretty()
```
See equipment by category name (get category _id first):
```js
db.equipments.find({ "location.district": "Mysuru" }).pretty()
```
See equipment under ₹1000/day:
```js
db.equipments.find({ daily_rate: { $lte: 1000 } }).sort({ daily_rate: 1 }).pretty()
```
See top rated equipment:
```js
db.equipments.find().sort({ rating: -1 }).limit(5).pretty()
```
Count by category:
```js
db.equipments.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }])
```

---

### 📅 RENTALS — See all bookings
```js
db.rentals.find().pretty()
```
See pending rentals:
```js
db.rentals.find({ status: "pending" }).pretty()
```
See confirmed rentals:
```js
db.rentals.find({ status: "confirmed" }).pretty()
```
See cancelled rentals:
```js
db.rentals.find({ status: "cancelled" }).pretty()
```
See paid rentals:
```js
db.rentals.find({ payment_status: "paid" }).pretty()
```
Count by status:
```js
db.rentals.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
```

---

### 💳 PAYMENTS — See all payments
```js
db.payments.find().pretty()
```
See successful payments:
```js
db.payments.find({ status: "success" }).pretty()
```
Total revenue collected:
```js
db.payments.aggregate([
  { $match: { status: "success" } },
  { $group: { _id: null, total: { $sum: "$amount" } } }
])
```

---

### ⭐ REVIEWS — See all reviews
```js
db.reviews.find().pretty()
```
See 5-star reviews:
```js
db.reviews.find({ rating: 5 }).pretty()
```

---

### 🏷️ CATEGORIES — See all 8 categories
```js
db.categories.find().pretty()
```

---

### 🔔 NOTIFICATIONS
```js
db.notifications.find().pretty()
```

---

## METHOD 3 — API Endpoints (Browser/Postman)

After starting the server (`node server.js`), open browser and visit:

| URL | What you see |
|-----|-------------|
| `http://localhost:5000/api/health` | Server status + collections list |
| `http://localhost:5000/api/equipment` | All 30 equipment (JSON) |
| `http://localhost:5000/api/categories` | All 8 categories |
| `http://localhost:5000/api/equipment?available=true` | Available only |
| `http://localhost:5000/api/equipment?available=false` | Rented only |
| `http://localhost:5000/api/equipment?sort=rating` | Top rated |
| `http://localhost:5000/api/equipment?category=CATEGORY_ID` | By category |
| `http://localhost:5000/api/equipment?district=Mysuru` | By district |

---

## METHOD 4 — MongoDB Atlas (Cloud)

If using MongoDB Atlas instead of local:
1. Go to https://cloud.mongodb.com
2. Click your cluster → **Browse Collections**
3. Select **kisanyantra** database
4. Click any collection to view documents

---

## 📋 COLLECTION SUMMARY

| Collection | Documents after seed | Purpose |
|-----------|---------------------|---------|
| **users** | 7 (1 farmer + 6 owners) | Auth & profiles |
| **categories** | 8 | Tractors, Harvesters, etc. |
| **equipments** | 30 | All farm machines |
| **rentals** | 0 (grows when users book) | Booking records |
| **reviews** | 0 (grows when users review) | Ratings |
| **payments** | 0 (grows after Razorpay pay) | Payment records |
| **notifications** | 0 (grows with activity) | Alerts |

---

## 🚀 Quick Setup Reminder

```bash
# 1. Install packages
npm install

# 2. Seed database (creates all collections + 30 equipment)
node seed.js

# 3. Start server
node server.js

# 4. Open browser
http://localhost:5000

# 5. View MongoDB
# Open MongoDB Compass → mongodb://localhost:27017 → kisanyantra
```

**Demo Login:**
- Farmer: `farmer@demo.com` / `demo1234`
- Owner:  `suresh@kisan.com` / `demo1234`
