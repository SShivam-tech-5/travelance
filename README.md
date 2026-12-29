# Travelance — Full-Stack Travel & Stays Booking Platform

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Razorpay](https://img.shields.io/badge/Payments-Razorpay-0C2451)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?logo=cloudinary&logoColor=white)

A modern, full-stack stays & travel booking web application separated cleanly into a **React.js (Vite) frontend** and a **Node.js / Express 5 REST API backend**. Browse curated destinations across 22 categories, view interactive photo mosaics and maps, leave star-rated reviews, manage your own listings in Host Studio, and book stays with live conflict checking and Razorpay or Cash on Arrival payments.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Environment Variables](#environment-variables)
- [Getting Started Locally](#getting-started-locally)
- [Frontend Routes](#frontend-routes)
- [Deployment Notes](#deployment-notes)
- [Security Highlights](#security-highlights)
- [Author](#author)

---

## Features

### Explore & Discovery
- Editorial hero banner with live stay/country/category stats, quick search bar, and popular destination chips.
- **22 stay categories** (`Trending`, `Rooms`, `Iconic cities`, `Mountain`, `Castles`, `Amazing Pools`, `Camping`, `Farms`, `Arctic`, `Domes`, `Boat`, `Beachfront`, `Heritage`, `Desert`, `Lakefront`, `Treehouse`, `Luxury`, `Cabins`, `Spiritual`, `Wildlife`, `Wellness`, `Countryside`) with scrollable navigation arrows.
- Search by title, location, country, or category.
- **Sort & Price Filtering** (`Featured`, `Price: Low to High`, `Price: High to Low`, `Top Rated`, and max price caps up to ₹20,000).
- Live **18% GST price toggle** updating all listing cards instantly.
- Persistent **Saved Stays / Wishlist** (`/wishlist`) synced across browser tabs via `localStorage`.

### Rich Listing Show Page
- Asymmetric **photo mosaic gallery** (up to 5 photos), touch-swipe mobile carousel, and fullscreen **keyboard-accessible lightbox** (`←`, `→`, `Esc`).
- Host card with verified badge, stay highlights, formatted description, and amenities grid.
- Interactive **MapTiler** location map with safe DOM popup content and graceful fallback UI.
- **Sticky booking sidebar** (desktop) and fixed bottom **Reserve bar** (mobile) with real-time availability validation and instant price breakdown.
- Full-width **Reviews section** with average score, 5★–1★ distribution bar chart, interactive star rating composer, and review deletion for authors.
- **Similar Stays** recommendations from the same category.

### Host Studio (Add & Edit Listings)
- Structured 4-step **Add Home** (`/listings/new`) and **Edit Listing** (`/listings/:id/edit`) pages.
- **Drag-and-drop multi-image uploader** (up to 5 photos) with cover photo selection, reorder, undoable removal of existing photos, and automatic **Cloudinary** cleanup on delete.
- Visual icon-grid category picker, live character counters, automatic MapTiler geocoding, GST & earnings estimate preview, and a **real-time listing card preview**.
- **My Listings** host dashboard (`/listings/my-listings`) with quick Edit & View actions.

### Booking, Payments & Receipts
- 3-step booking flow with progress indicator (`Dates → Payment → Receipt`).
- **Interactive month-by-month availability calendar** showing already-booked dates crossed out, hover range preview, quick-pick presets (`Weekend · 2 nights`, `3 nights`, `5 nights`, `1 week`), and instant overlap detection.
- Two payment methods:
  - **Cash on Arrival** (atomic save + conflict re-check)
  - **Online via Razorpay** (UPI, Cards, NetBanking with server-side HMAC-SHA256 signature verification)
- Auto-incrementing unique **receipt numbers** (`WL-YYYY-XXXXXX`) via MongoDB atomic counter.
- **Printable executive booking receipt** (`/bookings/:bookingId/receipt`) with `Copy Receipt #` and `Print / Save PDF`.
- **My Bookings dashboard** (`/my-bookings`) with stats strip (`Upcoming stays`, `Past trips`, `Total booked`), Upcoming/Past tabs, countdown pills, and cancellation before check-in.

### Authentication & Security
- Session-based authentication using **Passport.js** (`passport-local-mongoose`) backed by **MongoDB (`connect-mongo`)** with 7-day HTTP-only cookies.
- Split editorial Login & Signup pages with show/hide password toggles.
- Protected routes in both React (`ProtectedRoute`) and Express middleware (`isLoggedIn`, `isOwner`, `isReviewAuthor`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, React Router 7, Bootstrap 5 (grid & utilities), Font Awesome 6, MapTiler SDK, Razorpay Checkout |
| **Backend** | Node.js 24, Express 5, Mongoose 8, Passport.js, express-session, connect-mongo, Joi, Multer, Axios |
| **Database** | MongoDB Atlas |
| **Media Storage** | Cloudinary (`multer-storage-cloudinary`) |
| **Geocoding & Maps** | MapTiler API |
| **Payments** | Razorpay Node SDK + Checkout JS |

---

## Project Structure

```text
Travellers/
├── backend/
│   ├── controllers/
│   │   ├── bookings.js         # Availability, preview, cash/Razorpay booking, receipts
│   │   ├── listings.js         # CRUD, geocoding, search, category, Cloudinary cleanup
│   │   ├── reviews.js          # Create & delete reviews
│   │   └── users.js            # Auth endpoints (me, signup, login, logout)
│   ├── init/
│   │   ├── data.js             # Initial sample dataset
│   │   ├── index.js            # Base seed script
│   │   ├── seedIndia.js        # Indian destinations seed script (Wikimedia -> Cloudinary)
│   │   └── seedIndiaRemaining.js
│   ├── models/
│   │   ├── booking.js          # Booking schema with atomic receipt numbering
│   │   ├── counter.js          # Atomic counter for receipt numbers
│   │   ├── listing.js          # Listing schema with GeoJSON & 22 category enum
│   │   ├── review.js           # Review schema
│   │   └── user.js             # User schema with passport-local-mongoose
│   ├── routes/
│   │   ├── booking.js          # /api/listings/:id/bookings/*
│   │   ├── bookingGlobal.js    # /api/my-bookings, /api/bookings/:bookingId/*
│   │   ├── listing.js          # /api/listings/*
│   │   ├── review.js           # /api/listings/:id/reviews/*
│   │   └── user.js             # /api/auth/*
│   ├── utils/
│   │   ├── ExpressError.js     # Custom HTTP error class
│   │   └── wrapAsync.js        # Async route error wrapper
│   ├── app.js                  # Express app, CORS, session store, API routes
│   ├── cloudConfig.js          # Cloudinary & Multer storage configuration
│   ├── middleware.js           # Auth, ownership & Joi validation middleware
│   ├── schema.js               # Joi schemas (listing, review, booking)
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── favicon.jpg
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js       # Fetch wrapper with credentials & error handling
│   │   ├── components/         # Navbar, Footer, CategoryBar, ListingCard, ImageGallery,
│   │   │                       # ImageUploader, ListingMap, BookingCalendar, BookingSteps,
│   │   │                       # SortFilterBar, StarRating, SkeletonGrid, FlashMessage,
│   │   │                       # ProtectedRoute, BackToTop
│   │   ├── context/            # AuthContext, ConfigContext, FlashContext
│   │   ├── pages/              # ListingsPage, CategoryPage, SearchResultsPage, WishlistPage,
│   │   │                       # ListingDetailPage, NewListingPage, EditListingPage,
│   │   │                       # MyListingsPage, BookingNewPage, BookingPaymentPage,
│   │   │                       # BookingReceiptPage, MyBookingsPage, LoginPage, SignupPage,
│   │   │                       # NotFoundPage
│   │   ├── styles/             # style.css, app-extras.css, theme-upgrade.css, booking-suite.css
│   │   ├── utils/              # constants.js, wishlist.js
│   │   ├── App.jsx             # Router & ScrollToTop
│   │   └── main.jsx            # Entry point & providers
│   ├── index.html
│   ├── vite.config.js          # Vite config with /api -> http://localhost:8080 proxy
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## API Endpoints

### General
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/api/config` | Public | Public client keys (`mapToken`, `razorpayKeyId`) |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/auth/me` | Public | Get currently logged-in user (sanitized) |
| `POST` | `/api/auth/signup` | Public | Register a new account and start session |
| `POST` | `/api/auth/login` | Public | Login with username & password |
| `POST` | `/api/auth/logout` | User | Destroy active session |

### Listings (`/api/listings`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/listings` | Public | Fetch all listings with review ratings |
| `GET` | `/api/listings/search?q=` | Public | Search by title, location, country, or category |
| `GET` | `/api/listings/category/:category` | Public | Filter listings by category |
| `GET` | `/api/listings/my-listings` | User | Fetch listings owned by current user |
| `GET` | `/api/listings/:id` | Public | Fetch full listing details with owner & reviews |
| `POST` | `/api/listings` | User | Create listing (`multipart/form-data`, up to 5 images) |
| `PUT` | `/api/listings/:id` | Owner | Update listing, add images, or delete selected images |
| `DELETE` | `/api/listings/:id` | Owner | Delete listing & associated reviews |

### Reviews (`/api/listings/:id/reviews`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/listings/:id/reviews` | User | Add a star-rated review |
| `DELETE` | `/api/listings/:id/reviews/:reviewId` | Author | Delete own review |

### Bookings (`/api/listings/:id/bookings` & `/api`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/listings/:id/bookings/availability` | Public | Get listing summary & booked date ranges |
| `POST` | `/api/listings/:id/bookings/preview` | User | Validate dates, check conflicts, compute total |
| `POST` | `/api/listings/:id/bookings/cash` | User | Confirm Cash on Arrival booking |
| `POST` | `/api/listings/:id/bookings/create-razorpay-order` | User | Create a Razorpay order in INR paise |
| `POST` | `/api/listings/:id/bookings/verify-payment` | User | Verify HMAC-SHA256 signature & confirm online booking |
| `GET` | `/api/my-bookings` | User | Get upcoming & past bookings for current user |
| `GET` | `/api/bookings/:bookingId/receipt` | Booking Owner | Fetch booking receipt details |
| `DELETE` | `/api/bookings/:bookingId` | Booking Owner | Cancel an upcoming booking (before check-in) |

---

## Environment Variables

### `backend/.env`
Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
ATLASDB_URL=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>
SECRET=your_session_secret_here

CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_cloudinary_api_key
CLOUD_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_maptiler_token

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

CLIENT_URL=http://localhost:5173
PORT=8080
```

### `frontend/.env` *(optional for local dev)*
Copy `frontend/.env.example` to `frontend/.env`:

```env
# Leave empty locally to use the Vite dev proxy (/api -> http://localhost:8080)
# Set to your deployed backend URL in production
VITE_API_URL=
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** `v18+` (project targets `v24.13.0`)
- **MongoDB Atlas** database (or local MongoDB)
- **Cloudinary**, **MapTiler**, and **Razorpay** API credentials

### 1. Clone the repository
```bash
git clone https://github.com/SShivam-tech-5/Travellers.git
cd Travellers
```

### 2. Start the Backend API (`http://localhost:8080`)
```bash
cd backend
npm install
cp .env.example .env   # then add your real keys in backend/.env
npm run dev
```

*(On Windows PowerShell, use `npm.cmd` if `npm.ps1` execution policy is restricted.)*

### 3. Start the React Frontend (`http://localhost:5173`)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```

### 4. Production Build (Frontend)
```bash
cd frontend
npm run build
npm run preview
```

---

## Frontend Routes

| Route | Page | Access |
|---|---|---|
| `/` | Redirects to `/listings` | Public |
| `/listings` | Explore Home Page | Public |
| `/listings/search?q=` | Search Results | Public |
| `/listings/category/:category` | Category Filter Page | Public |
| `/listings/:id` | Listing Show Page | Public |
| `/wishlist` | Saved Stays / Wishlist | Public |
| `/login` | Login | Public |
| `/signup` | Sign Up | Public |
| `/listings/new` | Host Studio — Add Home | Protected |
| `/listings/:id/edit` | Host Studio — Edit Listing | Protected (Owner) |
| `/listings/my-listings` | Host Dashboard — My Listings | Protected |
| `/listings/:id/bookings/new` | Step 1 — Calendar & Dates | Protected |
| `/listings/:id/bookings/payment` | Step 2 — Confirm & Pay | Protected |
| `/bookings/:bookingId/receipt` | Step 3 — Printable Receipt | Protected (Owner) |
| `/my-bookings` | Traveller Dashboard — Trips | Protected |

---

## Deployment Notes

- **Backend (Render / Railway / Fly.io):**
  - Root directory: `backend/`
  - Start command: `node app.js`
  - Set `NODE_ENV=production` (enables `trust proxy`, `secure: true`, `sameSite: "none"` cookies for cross-domain auth)
  - Set `CLIENT_URL` to your deployed frontend origin (comma-separated if multiple)
- **Frontend (Vercel / Netlify):**
  - Root directory: `frontend/`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Set `VITE_API_URL` to your deployed backend URL (e.g., `https://api.yourdomain.com`)
  - Add a SPA fallback rewrite rule redirecting all routes to `/index.html`

---

## Security Highlights

- All `.env` files, `node_modules/`, and `dist/` build artifacts are excluded via `.gitignore`.
- User password hashes and salts are stripped from every API response (`sanitizeUser` & `.populate("owner", "_id username")`).
- Razorpay secret key never reaches the client; payment signatures are verified server-side using HMAC-SHA256.
- Double-booking race conditions are prevented with atomic date-range conflict checks during booking creation.
- MapTiler popups render via `setDOMContent` to prevent XSS from listing titles.
- Input payloads are validated on both client and server using **Joi**.

---

## Author

**Shivam Verma**  
GitHub: [@SShivam-tech-5](https://github.com/SShivam-tech-5)  
Repository: [Travellers](https://github.com/SShivam-tech-5/Travellers)
