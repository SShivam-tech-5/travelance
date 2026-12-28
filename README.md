# Travelance (Major Project)

A full-stack travel & stays booking app split into separate **React.js frontend** and **Node.js / Express REST API backend** folders.

## Project Structure

```text
majorproject/
├── backend/    # Express 5, MongoDB (Mongoose), Passport auth, Cloudinary, Razorpay REST API
└── frontend/   # React.js (Vite), React Router, MapTiler, Razorpay Checkout
```

## Features
- User signup, login, and logout with Passport session cookies
- Browse listings, filter by category, search destinations, toggle tax display
- Create, edit, and delete listings with multi-image Cloudinary uploads (up to 5 photos)
- Interactive MapTiler map on listing detail pages
- Add and delete star-rated reviews
- Booking flow with date conflict checking, Cash on Arrival, and Online Razorpay payment
- Printable booking receipts & My Bookings dashboard (Upcoming & Past stays)

## Setup & Running Locally

### 1. Backend API (`http://localhost:8080`)
```bash
cd backend
npm install
# Make sure backend/.env contains:
# ATLASDB_URL, SECRET, CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET, MAP_TOKEN, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
npm run dev
```

### 2. Frontend React App (`http://localhost:5173`)
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```

The Vite dev server automatically proxies `/api/*` requests to `http://localhost:8080`.
For production deployment, set `VITE_API_URL` in `frontend/.env` to your backend URL and `CLIENT_URL` in `backend/.env` to your frontend URL.
