# 🚑 Online Ambulance Booking System

A full-stack real-time ambulance booking and dispatch system built with **Flask** (Python) and **React** (Vite). Features GPS-based ambulance assignment, live driver tracking, OTP-verified patient pickup, and a comprehensive trip management system.

## ✨ Key Features

### Patient Portal
- 📍 **GPS-based booking** — Auto-detects location with reverse geocoding
- 🔍 **Smart hospital search** — Search hospitals by name with autocomplete suggestions
- 🗺️ **Live ambulance tracking** — Real-time 🚑 icon on map with ETA
- 📊 **Trip progress bar** — Visual status updates (Pending → Accepted → En Route → Arrived → Picked Up → Completed)
- 🔐 **OTP verification** — 4-digit PIN shown to patient for secure pickup verification
- 🆘 **SOS button** — Emergency alert during active trips
- ❌ **Cancel booking** — Cancel before pickup with one click

### Driver Portal
- 🔔 **Real-time dispatch alerts** — Audio + visual notifications for new bookings (5s polling)
- ✅ **Accept / Reject** — One-click trip acceptance with inline controls
- 🚗 **5-step trip flow** — Accepted → En Route → Arrived → OTP Verify → Completed
- 🗺️ **Active trip map** — Pickup + hospital markers with route line
- 📡 **Live GPS sharing** — Real-time location broadcast to patients
- 📞 **Call patient** — Real `tel:` links to open phone dialer
- 📊 **Earnings dashboard** — Total trips, earnings (₹30/km), trip history
- 🟢 **Online/Offline toggle** — Driver availability status

### Hospital Admin Dashboard
- 📋 **Manage bookings** — View and track all bookings across the system
- 🚑 **Fleet management** — Add ambulances with type, capacity, and pricing
- 🏥 **Register hospitals** — Add new hospitals with GPS coordinates

### System Features
- 🔒 **JWT authentication** — Secure role-based access (Patient, Driver, Admin)
- 📏 **50km radius constraint** — Ambulances and drivers assigned only within range
- 🚫 **Busy driver exclusion** — Drivers with active trips are not reassigned
- 🍞 **Toast notifications** — Beautiful slide-in notifications across all pages (no browser alerts)
- 🗂️ **Multi-tab demo** — Each tab has its own session (sessionStorage), allowing simultaneous Patient + Driver + Admin demo

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python 3, Flask, SQLAlchemy, Flask-JWT-Extended |
| **Frontend** | React 19, Vite, Tailwind CSS, React Leaflet |
| **Database** | SQLite (development) |
| **Maps** | OpenStreetMap + Leaflet + Nominatim geocoding |
| **Auth** | JWT (JSON Web Tokens) |

---

## 🚀 Setup & Installation

### Prerequisites
- **Python 3.8+**
- **Node.js 18+** and **npm**

### 1. Clone the Repository
```bash
git clone <repo-url>
cd AmbulanceBooking
```

### 2. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Seed the Database
This creates demo users, 47 real Indian hospitals, 23 ambulances, and 8 city-based drivers:
```bash
python seed.py
```

### 4. Start the Backend Server
```bash
python run.py
```
> Backend runs on **http://localhost:5000**

### 5. Frontend Setup (new terminal)
```bash
cd frontend
npm install
npm run dev
```
> Frontend runs on **http://localhost:5173**

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Patient** | `patient@demo.com` | `password123` |
| **Driver (Mumbai)** | `driver@demo.com` | `password123` |
| **Driver (Nagpur)** | `driver.nagpur@demo.com` | `password123` |
| **Driver (Delhi)** | `driver.delhi@demo.com` | `password123` |
| **Driver (Chennai)** | `driver.chennai@demo.com` | `password123` |
| **Driver (Pune)** | `driver.pune@demo.com` | `password123` |
| **Driver (Lucknow)** | `driver.lucknow@demo.com` | `password123` |
| **Driver (Hyderabad)** | `driver.hyd@demo.com` | `password123` |
| **Driver (Bangalore)** | `driver.blr@demo.com` | `password123` |
| **Hospital Admin** | `admin@demo.com` | `password123` |

---

## 🎮 How to Demo (College Presentation)

Open **3 browser tabs** — each tab maintains its own independent session:

### Tab 1 — Patient
1. Go to `http://localhost:5173`
2. Login as `patient@demo.com` / `password123`
3. Click **"📍 Locate Me"** or search for a pickup address
4. Select a hospital as dropoff
5. Click **"🚑 Book Ambulance Now"**
6. The tracking view opens automatically

### Tab 2 — Driver
1. Open a **new tab** → `http://localhost:5173`
2. Login as `driver.nagpur@demo.com` / `password123`
3. Click **"📍 Start GPS Tracking"** (allow location permission)
4. A 🚨 **notification banner** appears with the new booking
5. Click **✅ Accept** → **🚗 Start Driving** → **📍 Arrived**
6. Ask the patient (Tab 1) for the **4-digit OTP** shown on their screen
7. Enter the OTP → **🔐 Verify & Pick Up** → **🏁 Trip Completed**
8. See the **Ride Complete** summary with fare, distance, and duration

### Tab 3 — Hospital Admin
1. Open a **new tab** → `http://localhost:5173`
2. Login as `admin@demo.com` / `password123`
3. Monitor all bookings, manage fleet, register new hospitals

### Key Demo Points
- 🚑 Patient's map shows the ambulance icon moving in real-time
- 🔐 OTP ensures the correct patient is picked up
- 📊 Driver sees earnings dashboard with trip history
- 🍞 All notifications are beautiful toast pop-ups (no browser alerts)
- 📱 Click "📞 Call Patient" to open the phone dialer

---

## 📁 Project Structure

```
AmbulanceBooking/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # Flask app factory
│   │   ├── models.py            # User, Hospital, Ambulance, Booking models
│   │   ├── utils.py             # Distance calculation, ETA estimation
│   │   └── routes/
│   │       ├── auth.py          # Login, Register, GPS location update
│   │       ├── bookings.py      # CRUD, trip flow, OTP, tracking
│   │       ├── ambulances.py    # Fleet management
│   │       └── hospitals.py     # Hospital CRUD
│   ├── hospitalLists/
│   │   └── hospital.json        # 47 real Indian hospitals data
│   ├── config.py                # Flask configuration
│   ├── seed.py                  # Database seeder
│   ├── run.py                   # Entry point
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/axiosConfig.js   # Axios with JWT interceptor
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Toast.jsx        # Toast notification system
│   │   └── pages/
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── PatientDashboard.jsx
│   │       ├── DriverDashboard.jsx
│   │       └── HospitalDashboard.jsx
│   └── package.json
├── creds.txt                    # Demo credentials
└── README.md
```

---

## 🔄 Trip Lifecycle

```
Patient books ambulance
        │
        ▼
   ┌─────────┐
   │ Pending  │ ──── Driver Rejects ──→ Back to Pending (reassign)
   └────┬─────┘
        │ Driver Accepts
        ▼
   ┌─────────┐
   │ Accepted │
   └────┬─────┘
        │ Driver starts driving
        ▼
   ┌──────────┐
   │ En Route  │
   └────┬──────┘
        │ Driver arrives at pickup
        ▼
   ┌──────────┐
   │ Arrived   │ ──→ OTP generated, shown to patient
   └────┬──────┘
        │ OTP verified
        ▼
   ┌───────────┐
   │ Picked Up  │ ──→ Heading to hospital
   └────┬───────┘
        │ Trip finished
        ▼
   ┌───────────┐
   │ Completed  │ ──→ Ride summary (distance, fare, duration)
   └───────────┘
```

---

## 📡 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register (patient/driver only) |
| POST | `/api/auth/login` | No | Login, returns JWT |
| GET | `/api/auth/me` | JWT | Get current user |
| POST | `/api/auth/location` | JWT (driver) | Update GPS location |
| GET | `/api/bookings` | JWT | List bookings (role-filtered) |
| POST | `/api/bookings` | JWT (patient) | Create booking |
| GET | `/api/bookings/:id/track` | JWT | Real-time tracking data |
| PATCH | `/api/bookings/:id/status` | JWT | Update trip status |
| GET | `/api/ambulances` | JWT | List ambulances |
| POST | `/api/ambulances` | JWT (admin) | Add ambulance |
| GET | `/api/hospitals` | No | List hospitals |
| POST | `/api/hospitals` | JWT (admin) | Register hospital |
| GET | `/api/health` | No | Health check |

---

## ⚠️ Notes

- This project uses **SQLite** for development — no external database setup needed
- GPS tracking uses the **browser's Geolocation API** — allow location permission when prompted
- Maps use **OpenStreetMap** (free, no API key required)
- The `seed.py` script **drops and recreates** all tables — run it only for fresh setup
- JWT tokens expire after **24 hours**
