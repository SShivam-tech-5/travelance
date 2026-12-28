const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const bookingController = require("../controllers/bookings");

router.get("/bookings/:bookingId/receipt", isLoggedIn, wrapAsync(bookingController.showReceipt));
router.get("/my-bookings", isLoggedIn, wrapAsync(bookingController.myBookings));
router.delete("/bookings/:bookingId", isLoggedIn, wrapAsync(bookingController.cancelBooking));

module.exports = router;
