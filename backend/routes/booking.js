const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
const bookingController = require("../controllers/bookings");
const { isLoggedIn, validateBooking } = require("../middleware");

// Step 1: Get listing info and already booked dates (public date ranges only)
router.get("/availability", wrapAsync(bookingController.getAvailability));

// Step 2: Validate dates and compute booking preview
router.post("/preview", isLoggedIn, validateBooking, wrapAsync(bookingController.previewBooking));

// Cash booking confirm
router.post("/cash", isLoggedIn, wrapAsync(bookingController.createCashBooking));

// Online: Create Razorpay order
router.post("/create-razorpay-order", isLoggedIn, wrapAsync(bookingController.createRazorpayOrder));

// Online: Verify Razorpay payment & save booking
router.post("/verify-payment", isLoggedIn, wrapAsync(bookingController.verifyAndCreateOnlineBooking));

module.exports = router;
