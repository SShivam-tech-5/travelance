const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
// const { isLoggedIn } = require("../middleware");
const bookingController = require("../controllers/bookings");
const { isLoggedIn, validateBooking } = require("../middleware");

// Step 1: Booking form (select your dates)
router.get("/new", isLoggedIn, wrapAsync(bookingController.renderBookingForm));

// Step 2: Dates submit → Payment method page
// Dates submit → Payment page
router.post("/payment", isLoggedIn, validateBooking, wrapAsync(bookingController.renderPaymentPage));

// Cash booking confirm
router.post("/cash", isLoggedIn, wrapAsync(bookingController.createCashBooking));

// Online: Razorpay order create (AJAX)
router.post("/create-razorpay-order", isLoggedIn, wrapAsync(bookingController.createRazorpayOrder));

// Online: Payment verify & booking save
router.post("/verify-payment", isLoggedIn, wrapAsync(bookingController.verifyAndCreateOnlineBooking));

module.exports = router;
