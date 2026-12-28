import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { useWishlist } from "../utils/wishlist.js";
import {
  formatDate,
  formatINR,
  getAverageRating,
  getNights,
  RATING_LABELS,
  STAY_AMENITIES,
} from "../utils/constants.js";
import ImageGallery from "../components/ImageGallery.jsx";
import ListingMap from "../components/ListingMap.jsx";
import ListingCard from "../components/ListingCard.jsx";
import { StarRatingDisplay, StarRatingInput } from "../components/StarRating.jsx";

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currUser } = useAuth();
  const { showSuccess, showError } = useFlash();
  const { isSaved, toggleWishlist } = useWishlist();

  const [listing, setListing] = useState(null);
  const [similarListings, setSimilarListings] = useState([]);
  const [existingBookings, setExistingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  // Sticky booking card state
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [checkingDates, setCheckingDates] = useState(false);

  // Reviews form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  const fetchListing = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/listings/${id}`);
      setListing(data.listing);
    } catch (err) {
      showError(err.message || "Listing not found.");
      navigate("/listings");
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showError]);

  useEffect(() => {
    fetchListing();
    apiRequest(`/api/listings/${id}/bookings/availability`)
      .then((data) => setExistingBookings(data.existingBookings || []))
      .catch(() => {});
  }, [fetchListing, id]);

  useEffect(() => {
    if (!listing?.category) return;
    let active = true;
    apiRequest(`/api/listings/category/${encodeURIComponent(listing.category)}`)
      .then((data) => {
        if (!active) return;
        const others = (data.listings || [])
          .filter((item) => item._id !== listing._id)
          .slice(0, 4);
        setSimilarListings(others);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [listing?._id, listing?.category]);

  const bookedRanges = useMemo(
    () =>
      existingBookings.map((b) => ({
        checkIn: new Date(b.checkIn).toISOString().split("T")[0],
        checkOut: new Date(b.checkOut).toISOString().split("T")[0],
      })),
    [existingBookings]
  );

  const isDateBlocked = (dateStr) =>
    bookedRanges.some((r) => dateStr >= r.checkIn && dateStr < r.checkOut);

  const hasRangeOverlap = (inStr, outStr) =>
    bookedRanges.some((r) => inStr < r.checkOut && outStr > r.checkIn);

  const minCheckOut = useMemo(() => {
    if (!checkIn) return todayStr;
    const next = new Date(checkIn);
    next.setDate(next.getDate() + 1);
    return next.toISOString().split("T")[0];
  }, [checkIn, todayStr]);

  const nights = getNights(checkIn, checkOut);
  const subtotal = nights > 0 && listing ? nights * listing.price : 0;

  const reviews = listing?.reviews || [];
  const { avg: avgRating, count: reviewCount } = useMemo(
    () => getAverageRating(reviews),
    [reviews]
  );

  const ratingDistribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const key = Math.round(Number(r.rating));
      if (counts[key] != null) counts[key] += 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: reviews.length > 0 ? Math.round((counts[star] / reviews.length) * 100) : 0,
    }));
  }, [reviews]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showSuccess("Listing link copied to clipboard!");
    } catch {
      showError("Could not copy link.");
    }
  };

  const handleWishlist = () => {
    if (!listing) return;
    const nowSaved = toggleWishlist(listing._id);
    showSuccess(nowSaved ? "Saved to your wishlist!" : "Removed from wishlist.");
  };

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!currUser) {
      navigate("/login", {
        state: {
          from:
            checkIn && checkOut
              ? `/listings/${id}/bookings/payment?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
              : `/listings/${id}/bookings/new`,
        },
      });
      return;
    }

    if (!checkIn || !checkOut) {
      navigate(`/listings/${id}/bookings/new`);
      return;
    }

    if (hasRangeOverlap(checkIn, checkOut)) {
      showError("Your selected dates overlap with an existing booking. Please choose different dates.");
      return;
    }

    setCheckingDates(true);
    try {
      const data = await apiRequest(`/api/listings/${id}/bookings/preview`, {
        method: "POST",
        body: { checkIn, checkOut },
      });
      navigate(
        `/listings/${id}/bookings/payment?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`,
        { state: data }
      );
    } catch (err) {
      showError(err.message || "Selected dates are unavailable.");
    } finally {
      setCheckingDates(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!window.confirm("Are you sure you want to delete this listing?")) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/listings/${id}`, { method: "DELETE" });
      showSuccess("Listing deleted!");
      navigate("/listings");
    } catch (err) {
      showError(err.message || "Failed to delete listing.");
      setDeleting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showError("Please add a comment before submitting.");
      return;
    }
    setSubmittingReview(true);
    try {
      const data = await apiRequest(`/api/listings/${id}/reviews`, {
        method: "POST",
        body: { review: { rating, comment: comment.trim() } },
      });
      setListing((prev) => ({
        ...prev,
        reviews: [...(prev.reviews || []), data.review],
      }));
      setComment("");
      setRating(5);
      showSuccess("Thank you for sharing your review!");
    } catch (err) {
      showError(err.message || "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await apiRequest(`/api/listings/${id}/reviews/${reviewId}`, {
        method: "DELETE",
      });
      setListing((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r._id !== reviewId),
      }));
      showSuccess("Review deleted!");
    } catch (err) {
      showError(err.message || "Failed to delete review.");
    }
  };

  if (loading) {
    return (
      <div className="show-page">
        <div className="skeleton-box mb-3" style={{ height: 42, width: "55%" }} />
        <div className="skeleton-box mb-4" style={{ height: 420, width: "100%", borderRadius: 24 }} />
        <div className="show-body-grid">
          <div>
            <div className="skeleton-box mb-3" style={{ height: 70 }} />
            <div className="skeleton-box" style={{ height: 180 }} />
          </div>
          <div className="skeleton-box" style={{ height: 320, borderRadius: 24 }} />
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const ownerId = listing.owner?._id || listing.owner;
  const ownerUsername = listing.owner?.username || "Host";
  const isOwner = currUser && String(ownerId) === String(currUser._id);
  const saved = isSaved(listing._id);

  return (
    <div className="show-page">
      {/* Breadcrumb */}
      <nav className="show-breadcrumb" aria-label="Breadcrumb">
        <Link to="/listings">Explore</Link>
        <span>›</span>
        <Link to={`/listings/category/${encodeURIComponent(listing.category)}`}>
          {listing.category}
        </Link>
        <span>›</span>
        <span>{listing.location}</span>
      </nav>

      {/* Title & Action Header */}
      <header className="show-header">
        <div>
          <h1 className="show-title-lg">{listing.title}</h1>
          <div className="show-meta-strip">
            <span className="show-meta-item">
              <i className="fa-solid fa-star" style={{ color: "#f59e0b" }} />
              <strong>{avgRating || "New"}</strong>
              {reviewCount > 0 && (
                <a href="#reviews" style={{ color: "var(--ink-muted)", textDecoration: "underline" }}>
                  ({reviewCount} review{reviewCount !== 1 ? "s" : ""})
                </a>
              )}
            </span>
            <span className="show-meta-dot" />
            <span className="show-meta-item">
              <i className="fa-solid fa-location-dot" style={{ color: "var(--brand)" }} />
              {listing.location}, {listing.country}
            </span>
            <span className="show-meta-dot" />
            <span className="show-meta-item">
              <i className="fa-solid fa-tag" style={{ color: "var(--ink-muted)" }} />
              {listing.category}
            </span>
          </div>
        </div>

        <div className="show-action-btns">
          <button type="button" className="show-utility-btn" onClick={handleShare}>
            <i className="fa-solid fa-arrow-up-from-bracket" />
            Share
          </button>
          <button
            type="button"
            className={`show-utility-btn ${saved ? "saved" : ""}`}
            onClick={handleWishlist}
          >
            <i className={`${saved ? "fa-solid" : "fa-regular"} fa-heart`} />
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </header>

      {/* Asymmetric Photo Mosaic + Fullscreen Lightbox */}
      <ImageGallery listing={listing} />

      {/* Main 2-Column Content */}
      <div className="show-body-grid">
        {/* LEFT COLUMN */}
        <div>
          {/* Host Card */}
          <div className="host-card">
            <div className="host-card-left">
              <div className="host-avatar-lg">{ownerUsername.charAt(0).toUpperCase()}</div>
              <div>
                <h2 className="host-card-title">Hosted by {ownerUsername}</h2>
                <div className="host-card-sub">
                  Verified Travelance host &middot; {listing.category} stay
                </div>
              </div>
            </div>
            <span className="host-badge-pill">
              <i className="fa-solid fa-circle-check" />
              Verified
            </span>
          </div>

          {/* Highlights */}
          <div className="show-block">
            <div className="show-highlights">
              <div className="highlight-row">
                <div className="highlight-icon">
                  <i className="fa-solid fa-door-open" />
                </div>
                <div>
                  <div className="highlight-title">Seamless check-in experience</div>
                  <div className="highlight-desc">
                    Easy arrival instructions shared instantly once your booking is confirmed.
                  </div>
                </div>
              </div>
              <div className="highlight-row">
                <div className="highlight-icon">
                  <i className="fa-solid fa-location-dot" />
                </div>
                <div>
                  <div className="highlight-title">Prime {listing.location} setting</div>
                  <div className="highlight-desc">
                    Handpicked {listing.category.toLowerCase()} stay located in {listing.country}.
                  </div>
                </div>
              </div>
              <div className="highlight-row">
                <div className="highlight-icon">
                  <i className="fa-solid fa-calendar-check" />
                </div>
                <div>
                  <div className="highlight-title">Flexible cancellation policy</div>
                  <div className="highlight-desc">
                    Cancel upcoming bookings anytime before your check-in date from My Bookings.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <div className="show-block">
              <h2 className="show-block-title">About this stay</h2>
              <p className="show-desc-text">{listing.description}</p>
            </div>
          )}

          {/* Amenities Grid */}
          <div className="show-block">
            <h2 className="show-block-title">What this place offers</h2>
            <div className="amenities-grid">
              {STAY_AMENITIES.map((item) => (
                <div key={item.label} className="amenity-item">
                  <i className={item.icon} />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Map */}
          <div className="show-block" style={{ borderBottom: "none" }}>
            <div className="d-flex justify-content-between align-items-baseline flex-wrap gap-2 mb-3">
              <h2 className="show-block-title mb-0">Where you&apos;ll be</h2>
              <span style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                <i className="fa-solid fa-location-dot me-1" style={{ color: "var(--brand)" }} />
                {listing.location}, {listing.country}
              </span>
            </div>
            <div className="map-frame">
              <ListingMap listing={listing} />
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: "0.65rem" }}>
              Exact address and check-in coordinates are provided after your booking is confirmed.
            </p>
          </div>
        </div>

        {/* RIGHT STICKY BOOKING SIDEBAR */}
        <aside id="booking-card">
          <div className="booking-sidebar-sticky">
            <div className="booking-card-head">
              <div className="booking-card-price">
                &#8377;{formatINR(listing.price)} <span>/ night</span>
              </div>
              <div className="booking-card-rating">
                <i className="fa-solid fa-star" />
                {avgRating || "New"}
                {reviewCount > 0 && (
                  <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}>
                    ({reviewCount})
                  </span>
                )}
              </div>
            </div>

            {isOwner ? (
              <div className="host-controls-card">
                <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginBottom: "0.9rem" }}>
                  <i className="fa-solid fa-crown me-2" style={{ color: "var(--brand)" }} />
                  You are the host of this listing.
                </p>
                <div className="d-flex flex-column gap-2">
                  <Link
                    to={`/listings/${listing._id}/edit`}
                    className="btn btn-brand w-100"
                  >
                    <i className="fa-solid fa-pen-to-square me-2" />
                    Edit Listing
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger-soft w-100"
                    onClick={handleDeleteListing}
                    disabled={deleting}
                  >
                    <i className="fa-solid fa-trash me-2" />
                    {deleting ? "Deleting..." : "Delete Listing"}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReserve}>
                <div className="booking-dates-box">
                  <div className="booking-date-cell">
                    <label htmlFor="show-checkIn">Check-in</label>
                    <input
                      id="show-checkIn"
                      type="date"
                      min={todayStr}
                      value={checkIn}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && isDateBlocked(val)) {
                          showError("That date is already booked. Try another date.");
                          setCheckIn("");
                          return;
                        }
                        setCheckIn(val);
                        if (checkOut && val && checkOut <= val) setCheckOut("");
                      }}
                    />
                  </div>
                  <div className="booking-date-cell">
                    <label htmlFor="show-checkOut">Check-out</label>
                    <input
                      id="show-checkOut"
                      type="date"
                      min={minCheckOut}
                      value={checkOut}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && isDateBlocked(val)) {
                          showError("That date is already booked. Try another date.");
                          setCheckOut("");
                          return;
                        }
                        if (val && checkIn && hasRangeOverlap(checkIn, val)) {
                          showError("Selected date range overlaps an existing booking.");
                          setCheckOut("");
                          return;
                        }
                        setCheckOut(val);
                      }}
                    />
                  </div>
                </div>

                <button type="submit" className="reserve-btn-luxe" disabled={checkingDates}>
                  <i className="fa-solid fa-calendar-check" />
                  {checkingDates
                    ? "Checking availability..."
                    : !currUser
                    ? "Login to Reserve"
                    : nights > 0
                    ? `Reserve · ₹${formatINR(subtotal)}`
                    : "Choose Dates to Book"}
                </button>

                <p className="booking-note">
                  Pay securely online via Razorpay or cash on arrival.
                </p>

                {nights > 0 && (
                  <div className="booking-breakdown">
                    <div className="breakdown-row">
                      <span>
                        &#8377;{formatINR(listing.price)} × {nights} night
                        {nights !== 1 ? "s" : ""}
                      </span>
                      <span>&#8377;{formatINR(subtotal)}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Service &amp; booking fee</span>
                      <span style={{ color: "#166534", fontWeight: 500 }}>Free</span>
                    </div>
                    <div className="breakdown-total">
                      <span>Total</span>
                      <span>&#8377;{formatINR(subtotal)}</span>
                    </div>
                  </div>
                )}

                {existingBookings.length > 0 && (
                  <div className="booked-dates-mini">
                    <i className="fa-solid fa-circle-info me-1" />
                    <strong>{existingBookings.length}</strong> upcoming date range
                    {existingBookings.length !== 1 ? "s" : ""} already reserved.{" "}
                    <Link
                      to={`/listings/${listing._id}/bookings/new`}
                      style={{ color: "#92400e", fontWeight: 600 }}
                    >
                      View calendar
                    </Link>
                  </div>
                )}
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* FULL-WIDTH REVIEWS SECTION */}
      <section className="reviews-section" id="reviews">
        <div className="rating-summary-grid">
          {/* Score */}
          <div>
            <div className="rating-big-score">{avgRating || "—"}</div>
            <div className="my-2">
              <StarRatingDisplay rating={avgRating ? Math.round(Number(avgRating)) : 0} />
            </div>
            <div style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
              Based on {reviewCount} guest review{reviewCount !== 1 ? "s" : ""}
            </div>
          </div>

          {/* Distribution Bars */}
          <div>
            <div style={{ fontSize: "0.78rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-muted)", marginBottom: "0.75rem" }}>
              Rating Breakdown
            </div>
            {ratingDistribution.map((row) => (
              <div key={row.star} className="rating-bar-row">
                <span style={{ width: 22, fontWeight: 600, color: "var(--ink)" }}>
                  {row.star}★
                </span>
                <div className="rating-bar-track">
                  <div className="rating-bar-fill" style={{ width: `${row.pct}%` }} />
                </div>
                <span style={{ width: 28, textAlign: "right" }}>{row.count}</span>
              </div>
            ))}
          </div>

          {/* Review Composer */}
          <div>
            <div style={{ fontSize: "0.78rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-muted)", marginBottom: "0.65rem" }}>
              Leave a Review
            </div>
            {!currUser ? (
              <div className="p-3 rounded-3" style={{ background: "var(--surface-warm)" }}>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginBottom: "0.75rem" }}>
                  Sign in to share your experience with fellow travellers.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/listings/${listing._id}` }}
                  className="btn btn-brand btn-sm"
                >
                  Login to Review
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit}>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <StarRatingInput value={rating} onChange={setRating} />
                  <span style={{ fontSize: "0.78rem", color: "var(--brand)", fontWeight: 600 }}>
                    {RATING_LABELS[rating]}
                  </span>
                </div>
                <textarea
                  rows={2}
                  className="form-control mb-2"
                  placeholder="What did you love about this stay?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  style={{ minHeight: 74 }}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-brand btn-sm w-100"
                  disabled={submittingReview}
                >
                  {submittingReview ? "Posting..." : "Post Review"}
                </button>
              </form>
            )}
          </div>
        </div>

        {reviews.length > 0 ? (
          <div className="reviews-grid-2col">
            {reviews.map((review) => {
              const authorId = review.author?._id || review.author;
              const authorName = review.author?.username || "Guest";
              const canDelete = currUser && String(authorId) === String(currUser._id);
              return (
                <article key={review._id} className="review-card-luxe">
                  <div className="review-author-row">
                    <div className="review-author-meta">
                      <div className="review-avatar">
                        {authorName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="review-author-name">@{authorName}</div>
                        <div className="review-date-text">
                          {formatDate(review.createdAt, { month: "short", year: "numeric" })}
                        </div>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm review-del-btn"
                        onClick={() => handleDeleteReview(review._id)}
                        aria-label="Delete review"
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    )}
                  </div>

                  <div className="mb-2">
                    <StarRatingDisplay rating={review.rating} />
                  </div>
                  <p className="review-comment">{review.comment}</p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4" style={{ color: "var(--ink-muted)" }}>
            <i className="fa-regular fa-comment-dots mb-2" style={{ fontSize: "2rem" }} />
            <p className="mb-0">No reviews yet — be the first guest to share your thoughts!</p>
          </div>
        )}
      </section>

      {/* Similar Stays Section */}
      {similarListings.length > 0 && (
        <section className="similar-section">
          <div className="section-bar mt-0">
            <div>
              <h2 className="section-bar-title">Similar {listing.category} stays</h2>
              <span className="section-bar-meta">Explore more places you might love</span>
            </div>
            <Link
              to={`/listings/category/${encodeURIComponent(listing.category)}`}
              className="btn btn-outline-ink btn-sm"
            >
              View all {listing.category}
            </Link>
          </div>
          <div className="listings-grid-modern mb-0">
            {similarListings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Reserve Bar */}
      {!isOwner && (
        <div className="mobile-reserve-bar no-print">
          <div>
            <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--ink)" }}>
              &#8377;{formatINR(listing.price)}{" "}
              <span style={{ fontWeight: 400, fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                / night
              </span>
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
              <i className="fa-solid fa-star me-1" style={{ color: "#f59e0b" }} />
              {avgRating || "New"}
              {reviewCount > 0 ? ` (${reviewCount})` : ""}
            </div>
          </div>

          <a href="#booking-card" className="reserve-btn-luxe" style={{ width: "auto", padding: "0.68rem 1.4rem" }}>
            {currUser ? "Reserve" : "Login to Book"}
          </a>
        </div>
      )}
    </div>
  );
}
