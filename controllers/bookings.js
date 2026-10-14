const Booking = require("../models/booking");
const Listing = require("../models/listing");
const Razorpay = require("razorpay");
const crypto = require("crypto");

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ─── Helper: date conflict check ─────────────────────────────────────────────
async function hasConflict(listingId, checkIn, checkOut, excludeBookingId = null) {
  const query = {
    listing: listingId,
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  };
  if (excludeBookingId) query._id = { $ne: excludeBookingId };
  const conflict = await Booking.findOne(query);
  return !!conflict;
}

// ─── Helper: validate dates ───────────────────────────────────────────────────
function validateDates(checkInDate, checkOutDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (checkInDate < today) return "Check-in date cannot be in the past!";
  if (checkOutDate <= checkInDate) return "Check-out date must be after the check-in date!";
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1: Booking form (select your dates)
// GET /listings/:id/bookings/new
// ─────────────────────────────────────────────────────────────────────────────
module.exports.renderBookingForm = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing Not Found!");
    return res.redirect("/listings");
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingBookings = await Booking.find({
    listing: id,
    checkOut: { $gt: today },
  }).select("checkIn checkOut");

  res.render("bookings/new.ejs", { listing, existingBookings });
};

// ─────────────────────────────────────────────────────────────────────────────
// STEP 2: Dates submitted → show payment method page
// POST /listings/:id/bookings/payment
// ─────────────────────────────────────────────────────────────────────────────
module.exports.renderPaymentPage = async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut } = req.body;

  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing Not Found!!");
    return res.redirect("/listings");
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  const dateError = validateDates(checkInDate, checkOutDate);
  if (dateError) {
    req.flash("error", dateError);
    return res.redirect(`/listings/${id}/bookings/new`);
  }

  if (listing.owner.equals(req.user._id)) {
    req.flash("error", "You cannot book your own listing!");
    return res.redirect(`/listings/${id}`);
  }

  const conflict = await hasConflict(id, checkInDate, checkOutDate);
  if (conflict) {
    req.flash("error", "These dates are already booked! Please choose different dates.");
    return res.redirect(`/listings/${id}/bookings/new`);
  }

  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
  const totalPrice = nights * listing.price;

  // Save dates in session so they are available on the payment step
  req.session.pendingBooking = {
    listingId: id,
    checkIn,
    checkOut,
    nights,
    totalPrice,
  };

  res.render("bookings/payment.ejs", {
    listing,
    checkIn,
    checkOut,
    nights,
    totalPrice,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// CASH BOOKING
// POST /listings/:id/bookings/cash
// ─────────────────────────────────────────────────────────────────────────────
module.exports.createCashBooking = async (req, res) => {
  const pending = req.session.pendingBooking;
  if (!pending) {
    req.flash("error", "Session expired, please try again!");
    return res.redirect("/listings");
  }

  const listing = await Listing.findById(pending.listingId).populate("owner");
  const checkInDate = new Date(pending.checkIn);
  const checkOutDate = new Date(pending.checkOut);

  // Save the booking first (atomic insert)
  const newBooking = new Booking({
    listing: pending.listingId,
    user: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    totalPrice: pending.totalPrice,
    paymentMethod: "cash",
    paymentStatus: "pending",
  });
  await newBooking.save();

  // Now check if someone else booked these same dates before us
  const conflict = await Booking.findOne({
    listing: pending.listingId,
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
    _id: { $ne: newBooking._id },
  }).sort({ createdAt: 1 });

  if (conflict && conflict.createdAt < newBooking.createdAt) {
    await Booking.findByIdAndDelete(newBooking._id);
    delete req.session.pendingBooking;
    req.flash("error", "Sorry! These dates were just booked by someone else. Please choose different dates.");
    return res.redirect(`/listings/${pending.listingId}/bookings/new`);
  }

  delete req.session.pendingBooking;
  req.flash("success", "Booking confirmed! Download your receipt.");
  res.redirect(`/bookings/${newBooking._id}/receipt`);
};

// ─────────────────────────────────────────────────────────────────────────────
// ONLINE: Razorpay Order Create
// POST /listings/:id/bookings/create-razorpay-order
// ─────────────────────────────────────────────────────────────────────────────
module.exports.createRazorpayOrder = async (req, res) => {
  const pending = req.session.pendingBooking;
  if (!pending) {
    return res.status(400).json({ error: "Session expire ho gayi!" });
  }

  try {
    const order = await razorpay.orders.create({
      amount: pending.totalPrice * 100, // amount in paise (smallest INR unit)
      currency: "INR",
      receipt: `wl_${Date.now()}`,
      notes: {
        listingId: pending.listingId,
        userId: req.user._id.toString(),
      },
    });
    res.json({ orderId: order.id, amount: order.amount });
  } catch (err) {
    console.error("Razorpay order error:", err);
    res.status(500).json({ error: "Failed to create payment order!" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ONLINE: Verify payment and save booking
// POST /listings/:id/bookings/verify-payment
// ─────────────────────────────────────────────────────────────────────────────
module.exports.verifyAndCreateOnlineBooking = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const pending = req.session.pendingBooking;

  if (!pending) {
    req.flash("error", "Session expired!");
    return res.redirect("/listings");
  }

  // Verify signature (required for security)
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    req.flash("error", "Payment verification failed! Please contact support.");
    return res.redirect(`/listings/${pending.listingId}`);
  }

  const checkInDate = new Date(pending.checkIn);
  const checkOutDate = new Date(pending.checkOut);

  // Save the booking first (atomic insert)
  const newBooking = new Booking({
    listing: pending.listingId,
    user: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    totalPrice: pending.totalPrice,
    paymentMethod: "online",
    paymentStatus: "paid",
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });
  await newBooking.save();

  // Now check if someone else booked these same dates before us
  const conflict = await Booking.findOne({
    listing: pending.listingId,
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
    _id: { $ne: newBooking._id },
  }).sort({ createdAt: 1 });

  if (conflict && conflict.createdAt < newBooking.createdAt) {
    await Booking.findByIdAndDelete(newBooking._id);
    delete req.session.pendingBooking;
    req.flash("error", "Dates conflict occurred! Payment was successful, a refund will be processed. Please contact support.");
    return res.redirect(`/listings/${pending.listingId}`);
  }

  delete req.session.pendingBooking;
  req.flash("success", "Payment successful! Booking confirmed.");
  res.redirect(`/bookings/${newBooking._id}/receipt`);
};

// ─────────────────────────────────────────────────────────────────────────────
// RECEIPT PAGE
// GET /bookings/:bookingId/receipt
// ─────────────────────────────────────────────────────────────────────────────
module.exports.showReceipt = async (req, res) => {
  const { bookingId } = req.params;
  const booking = await Booking.findById(bookingId)
    .populate("listing")
    .populate("user");

  if (!booking) {
    req.flash("error", "Booking not found!");
    return res.redirect("/my-bookings");
  }

  // Only the booking owner can view the receipt
  if (!booking.user._id.equals(req.user._id)) {
    req.flash("error", "This booking does not belong to you!");
    return res.redirect("/my-bookings");
  }

  res.render("bookings/receipt.ejs", { booking });
};

// ─────────────────────────────────────────────────────────────────────────────
// MY BOOKINGS
// GET /my-bookings
// ─────────────────────────────────────────────────────────────────────────────
module.exports.myBookings = async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ checkIn: 1 });

  const upcomingBookings = bookings.filter((b) => b.checkOut >= today);
  const pastBookings = bookings.filter((b) => b.checkOut < today);

  res.render("bookings/myBookings.ejs", { upcomingBookings, pastBookings });
};

// ─────────────────────────────────────────────────────────────────────────────
// CANCEL BOOKING
// DELETE /bookings/:bookingId
// ─────────────────────────────────────────────────────────────────────────────
module.exports.cancelBooking = async (req, res) => {
  const { bookingId } = req.params;
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    req.flash("error", "Booking not found!");
    return res.redirect("/my-bookings");
  }
  if (!booking.user.equals(req.user._id)) {
    req.flash("error", "This booking does not belong to you!");
    return res.redirect("/my-bookings");
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (booking.checkIn <= today) {
    req.flash("error", "Cannot cancel a booking that has already started or is in the past!");
    return res.redirect("/my-bookings");
  }

  await Booking.findByIdAndDelete(bookingId);
  req.flash("success", "Booking cancelled!");
  res.redirect("/my-bookings");
};
