const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const bookingController = require("../controllers/bookings");

// Receipt page
router.get(
  "/bookings/:bookingId/receipt",
  isLoggedIn,
  wrapAsync(bookingController.showReceipt)
);

// My bookings
router.get(
  "/my-bookings",
  isLoggedIn,
  wrapAsync(bookingController.myBookings)
);

// Cancel booking
router.delete(
  "/bookings/:bookingId",
  isLoggedIn,
  wrapAsync(bookingController.cancelBooking)
);

module.exports = router;