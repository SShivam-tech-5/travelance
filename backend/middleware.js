const Listing = require("./models/listing");
const Review = require("./models/review");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema, bookingSchema } = require("./schema.js");

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: "You must be logged in to do that." });
  }
  next();
};

module.exports.isOwner = async (req, res, next) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    return res.status(404).json({ error: "Listing not found." });
  }
  if (!listing.owner.equals(req.user._id)) {
    return res.status(403).json({ error: "You are not the owner of this listing." });
  }
  next();
};

module.exports.validateListing = (req, res, next) => {
  const { error } = listingSchema.validate(req.body);
  if (error) {
    const errmsg = error.details.map((el) => el.message).join(", ");
    throw new ExpressError(400, errmsg);
  }
  next();
};

module.exports.validatereview = (req, res, next) => {
  const reviewPayload = req.body.review ? req.body.review : req.body;
  const { error } = reviewSchema.validate({ review: reviewPayload });
  if (error) {
    const errmsg = error.details.map((el) => el.message).join(", ");
    throw new ExpressError(400, errmsg);
  }
  req.body.review = reviewPayload;
  next();
};

module.exports.isReviewAuthor = async (req, res, next) => {
  const { reviewId } = req.params;
  const review = await Review.findById(reviewId);
  if (!review) {
    return res.status(404).json({ error: "Review not found." });
  }
  if (!review.author.equals(req.user._id)) {
    return res.status(403).json({ error: "You are not the author of this review." });
  }
  next();
};

module.exports.validateBooking = (req, res, next) => {
  const checkIn = new Date(req.body.checkIn);
  const checkOut = new Date(req.body.checkOut);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    throw new ExpressError(400, "Please provide valid check-in and check-out dates.");
  }
  const { error } = bookingSchema.validate({ checkIn, checkOut });
  if (error) {
    const errmsg = error.details.map((el) => el.message).join(", ");
    throw new ExpressError(400, errmsg);
  }
  next();
};
