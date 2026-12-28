const Booking = require("../models/booking");
const Listing = require("../models/listing");
const Razorpay = require("razorpay");
const crypto = require("crypto");

function getRazorpayClient() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// Helper: date conflict check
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

// Helper: validate dates
function validateDates(checkInDate, checkOutDate) {
  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    return "Please select valid check-in and check-out dates.";
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (checkInDate < today) return "Check-in date cannot be in the past!";
  if (checkOutDate <= checkInDate) return "Check-out date must be after the check-in date!";
  return null;
}

// Helper: resolve and validate pending booking details from request body or session
async function resolveAndValidateBooking(req) {
  const { id } = req.params;
  const checkIn = req.body.checkIn || req.session.pendingBooking?.checkIn;
  const checkOut = req.body.checkOut || req.session.pendingBooking?.checkOut;
  const listingId = id || req.session.pendingBooking?.listingId;

  if (!listingId || !checkIn || !checkOut) {
    return { error: "Booking dates missing. Please select dates again.", status: 400 };
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return { error: "Listing not found!", status: 404 };
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const dateError = validateDates(checkInDate, checkOutDate);
  if (dateError) {
    return { error: dateError, status: 400 };
  }

  if (listing.owner.equals(req.user._id)) {
    return { error: "You cannot book your own listing!", status: 403 };
  }

  const conflict = await hasConflict(listingId, checkInDate, checkOutDate);
  if (conflict) {
    return {
      error: "These dates are already booked! Please choose different dates.",
      status: 409,
    };
  }

  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
  const totalPrice = nights * listing.price;

  return {
    listing,
    listingId,
    checkIn,
    checkOut,
    checkInDate,
    checkOutDate,
    nights,
    totalPrice,
  };
}

// GET /api/listings/:id/bookings/availability
module.exports.getAvailability = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id).populate("owner", "_id username");
  if (!listing) {
    return res.status(404).json({ error: "Listing not found!" });
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingBookings = await Booking.find({
    listing: id,
    checkOut: { $gt: today },
  }).select("checkIn checkOut");

  res.json({ listing, existingBookings });
};

// POST /api/listings/:id/bookings/preview
module.exports.previewBooking = async (req, res) => {
  const resolved = await resolveAndValidateBooking(req);
  if (resolved.error) {
    return res.status(resolved.status).json({ error: resolved.error });
  }

  const { listing, listingId, checkIn, checkOut, nights, totalPrice } = resolved;

  req.session.pendingBooking = {
    listingId,
    checkIn,
    checkOut,
    nights,
    totalPrice,
  };

  res.json({
    listing,
    checkIn,
    checkOut,
    nights,
    totalPrice,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  });
};

// POST /api/listings/:id/bookings/cash
module.exports.createCashBooking = async (req, res) => {
  const resolved = await resolveAndValidateBooking(req);
  if (resolved.error) {
    return res.status(resolved.status).json({ error: resolved.error });
  }

  const { listingId, checkInDate, checkOutDate, totalPrice } = resolved;

  const newBooking = new Booking({
    listing: listingId,
    user: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    totalPrice,
    paymentMethod: "cash",
    paymentStatus: "pending",
  });
  await newBooking.save();

  // Atomic double-check against race condition
  const conflict = await Booking.findOne({
    listing: listingId,
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
    _id: { $ne: newBooking._id },
  }).sort({ createdAt: 1 });

  if (conflict && conflict.createdAt < newBooking.createdAt) {
    await Booking.findByIdAndDelete(newBooking._id);
    delete req.session.pendingBooking;
    return res.status(409).json({
      error: "Sorry! These dates were just booked by someone else. Please choose different dates.",
    });
  }

  delete req.session.pendingBooking;
  res.status(201).json({
    booking: newBooking,
    message: "Booking confirmed! Download your receipt.",
  });
};

// POST /api/listings/:id/bookings/create-razorpay-order
module.exports.createRazorpayOrder = async (req, res) => {
  const resolved = await resolveAndValidateBooking(req);
  if (resolved.error) {
    return res.status(resolved.status).json({ error: resolved.error });
  }

  try {
    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: resolved.totalPrice * 100, // in paise
      currency: "INR",
      receipt: `wl_${Date.now()}`,
      notes: {
        listingId: resolved.listingId.toString(),
        userId: req.user._id.toString(),
      },
    });
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Razorpay order error:", err);
    res.status(500).json({ error: "Failed to create payment order!" });
  }
};

// POST /api/listings/:id/bookings/verify-payment
module.exports.verifyAndCreateOnlineBooking = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: "Incomplete payment verification data." });
  }

  const resolved = await resolveAndValidateBooking(req);
  if (resolved.error) {
    return res.status(resolved.status).json({ error: resolved.error });
  }

  // Verify signature
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({
      error: "Payment verification failed! Please contact support.",
    });
  }

  const { listingId, checkInDate, checkOutDate, totalPrice } = resolved;

  const newBooking = new Booking({
    listing: listingId,
    user: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    totalPrice,
    paymentMethod: "online",
    paymentStatus: "paid",
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });
  await newBooking.save();

  const conflict = await Booking.findOne({
    listing: listingId,
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
    _id: { $ne: newBooking._id },
  }).sort({ createdAt: 1 });

  if (conflict && conflict.createdAt < newBooking.createdAt) {
    await Booking.findByIdAndDelete(newBooking._id);
    delete req.session.pendingBooking;
    return res.status(409).json({
      error: "Dates conflict occurred! Payment was successful, a refund will be processed. Please contact support.",
    });
  }

  delete req.session.pendingBooking;
  res.status(201).json({
    booking: newBooking,
    message: "Payment successful! Booking confirmed.",
  });
};

// GET /api/bookings/:bookingId/receipt
module.exports.showReceipt = async (req, res) => {
  const { bookingId } = req.params;
  const booking = await Booking.findById(bookingId)
    .populate("listing")
    .populate("user", "_id username email");

  if (!booking) {
    return res.status(404).json({ error: "Booking not found!" });
  }
  if (!booking.user._id.equals(req.user._id)) {
    return res.status(403).json({ error: "This booking does not belong to you!" });
  }

  res.json({ booking });
};

// GET /api/my-bookings
module.exports.myBookings = async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ checkIn: 1 });

  const upcomingBookings = bookings.filter((b) => b.checkOut >= today);
  const pastBookings = bookings.filter((b) => b.checkOut < today);

  res.json({ upcomingBookings, pastBookings });
};

// DELETE /api/bookings/:bookingId
module.exports.cancelBooking = async (req, res) => {
  const { bookingId } = req.params;
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return res.status(404).json({ error: "Booking not found!" });
  }
  if (!booking.user.equals(req.user._id)) {
    return res.status(403).json({ error: "This booking does not belong to you!" });
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (booking.checkIn <= today) {
    return res.status(400).json({
      error: "Cannot cancel a booking that has already started or is in the past!",
    });
  }

  await Booking.findByIdAndDelete(bookingId);
  res.json({ message: "Booking cancelled!" });
};
