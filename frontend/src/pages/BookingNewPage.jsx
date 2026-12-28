import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { cloudinaryTransform, formatDate, formatINR, getNights } from "../utils/constants.js";
import { useFlash } from "../context/FlashContext.jsx";
import BookingSteps from "../components/BookingSteps.jsx";
import BookingCalendar from "../components/BookingCalendar.jsx";

function addDaysStr(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export default function BookingNewPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showError } = useFlash();

  const [listing, setListing] = useState(null);
  const [existingBookings, setExistingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") || "");
  const [submitting, setSubmitting] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/listings/${id}/bookings/availability`)
      .then((data) => {
        if (!active) return;
        setListing(data.listing);
        setExistingBookings(data.existingBookings || []);
      })
      .catch((err) => {
        if (active) {
          showError(err.message || "Listing not found.");
          navigate("/listings");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate, showError]);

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

  const handleQuickPreset = (numNights) => {
    let start = checkIn && checkIn >= todayStr ? checkIn : addDaysStr(todayStr, 1);
    // Find first conflict-free window up to 60 days ahead
    for (let offset = 0; offset < 60; offset++) {
      const candidateIn = offset === 0 ? start : addDaysStr(todayStr, offset);
      const candidateOut = addDaysStr(candidateIn, numNights);
      if (!hasRangeOverlap(candidateIn, candidateOut)) {
        setCheckIn(candidateIn);
        setCheckOut(candidateOut);
        return;
      }
    }
    showError(`Could not find ${numNights} consecutive open nights in the next 60 days.`);
  };

  const handleCheckInInput = (val) => {
    if (val && isDateBlocked(val)) {
      showError("This date is already booked. Please choose another date.");
      setCheckIn("");
      return;
    }
    setCheckIn(val);
    if (checkOut && val && checkOut <= val) setCheckOut("");
  };

  const handleCheckOutInput = (val) => {
    if (val && isDateBlocked(val)) {
      showError("This date is already booked. Please choose another date.");
      setCheckOut("");
      return;
    }
    if (val && checkIn && hasRangeOverlap(checkIn, val)) {
      showError("Your selected range overlaps an existing booking.");
      setCheckOut("");
      return;
    }
    setCheckOut(val);
  };

  const minCheckOut = checkIn ? addDaysStr(checkIn, 1) : todayStr;
  const nights = getNights(checkIn, checkOut);
  const estimatedTotal = nights > 0 && listing ? nights * listing.price : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut) {
      showError("Please select both check-in and check-out dates.");
      return;
    }
    if (hasRangeOverlap(checkIn, checkOut)) {
      showError("Your selected range overlaps an existing booking.");
      return;
    }
    setSubmitting(true);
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
      showError(err.message || "Could not proceed with these dates.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="booking-flow-page">
        <div className="skeleton-box mb-3" style={{ height: 40, width: "45%" }} />
        <div className="booking-flow-grid">
          <div className="skeleton-box" style={{ height: 420, borderRadius: 22 }} />
          <div className="skeleton-box" style={{ height: 340, borderRadius: 24 }} />
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const thumbUrl =
    listing.images && listing.images.length > 0
      ? cloudinaryTransform(listing.images[0].url, "w_260,h_200,c_fill")
      : "";

  return (
    <div className="booking-flow-page">
      <BookingSteps activeStep={1} />

      <nav className="show-breadcrumb" aria-label="Breadcrumb">
        <Link to="/listings">Explore</Link>
        <span>›</span>
        <Link to={`/listings/${listing._id}`}>{listing.title}</Link>
        <span>›</span>
        <span>Select Dates</span>
      </nav>

      <header className="booking-flow-header">
        <h1 className="booking-flow-title">
          Plan your stay<em>.</em>
        </h1>
        <p className="booking-flow-sub">
          Pick available check-in and check-out dates directly from the live calendar.
        </p>
      </header>

      <div className="booking-flow-grid">
        {/* LEFT: Calendar + Manual Inputs */}
        <div>
          <section className="bk-luxe-card">
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
              <div>
                <h2 className="bk-luxe-card-title">Choose your dates</h2>
                <p className="bk-luxe-card-sub">
                  {checkIn && !checkOut
                    ? "Now select your check-out date."
                    : nights > 0
                    ? `${nights} night${nights !== 1 ? "s" : ""} selected`
                    : "Tap any available check-in date to begin."}
                </p>
              </div>
              {(checkIn || checkOut) && (
                <button
                  type="button"
                  className="btn btn-outline-ink btn-sm"
                  onClick={() => {
                    setCheckIn("");
                    setCheckOut("");
                  }}
                >
                  Clear dates
                </button>
              )}
            </div>

            <div className="quick-stay-row">
              <span className="quick-stay-label">Quick pick:</span>
              {[2, 3, 5, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="quick-stay-chip"
                  onClick={() => handleQuickPreset(n)}
                >
                  {n === 2 ? "Weekend · 2 nights" : n === 7 ? "1 week" : `${n} nights`}
                </button>
              ))}
            </div>

            <BookingCalendar
              checkIn={checkIn}
              checkOut={checkOut}
              bookedRanges={bookedRanges}
              onSelectRange={(newIn, newOut) => {
                setCheckIn(newIn);
                setCheckOut(newOut);
              }}
              onBlockedClick={showError}
            />

            {/* Direct Date Inputs (always synced with calendar) */}
            <div className="date-grid mt-3">
              <div className="date-field">
                <label htmlFor="checkIn">Check-in</label>
                <input
                  type="date"
                  id="checkIn"
                  min={todayStr}
                  value={checkIn}
                  onChange={(e) => handleCheckInInput(e.target.value)}
                />
              </div>
              <div className="date-field">
                <label htmlFor="checkOut">Check-out</label>
                <input
                  type="date"
                  id="checkOut"
                  min={minCheckOut}
                  value={checkOut}
                  onChange={(e) => handleCheckOutInput(e.target.value)}
                />
              </div>
            </div>

            {existingBookings.length > 0 && (
              <div className="booked-alert mt-3">
                <div className="booked-alert-title">
                  <i className="fa-solid fa-calendar-xmark" />
                  Upcoming reserved dates
                </div>
                <ul className="booked-dates-list">
                  {existingBookings.map((b, i) => (
                    <li key={b._id || i}>
                      {formatDate(b.checkIn, { day: "numeric", month: "short" })} →{" "}
                      {formatDate(b.checkOut, { day: "numeric", month: "short" })}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="bk-luxe-card">
            <h2 className="bk-luxe-card-title">Booking reassurance</h2>
            <div className="guarantee-list">
              <div className="guarantee-item">
                <i className="fa-solid fa-circle-check" />
                <span>Free cancellation anytime before your check-in date.</span>
              </div>
              <div className="guarantee-item">
                <i className="fa-solid fa-circle-check" />
                <span>Choose between online Razorpay checkout or cash on arrival.</span>
              </div>
              <div className="guarantee-item">
                <i className="fa-solid fa-circle-check" />
                <span>Instant digital receipt generated as soon as you confirm.</span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT: Sticky Trip Summary */}
        <aside>
          <form className="trip-summary-sticky" onSubmit={handleSubmit}>
            <div className="trip-listing-row">
              {thumbUrl ? (
                <img src={thumbUrl} className="trip-listing-thumb" alt={listing.title} />
              ) : (
                <div className="trip-listing-thumb d-flex align-items-center justify-content-center">
                  <i className="fa-solid fa-house" style={{ color: "var(--brand)" }} />
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div className="trip-listing-cat">{listing.category}</div>
                <div className="trip-listing-title">{listing.title}</div>
                <div className="trip-listing-loc">
                  <i className="fa-solid fa-location-dot me-1" style={{ color: "var(--brand)" }} />
                  {listing.location}, {listing.country}
                </div>
              </div>
            </div>

            <div className="trip-date-pair">
              <div className="trip-date-box">
                <div className="trip-date-box-label">Check-in</div>
                <div className="trip-date-box-val">
                  {checkIn ? formatDate(checkIn) : "Select date"}
                </div>
              </div>
              <div className="trip-date-box">
                <div className="trip-date-box-label">Check-out</div>
                <div className="trip-date-box-val">
                  {checkOut ? formatDate(checkOut) : "Select date"}
                </div>
              </div>
            </div>

            <div className="trip-price-rows">
              <div className="trip-price-row">
                <span>Nightly rate</span>
                <span>₹{formatINR(listing.price)}</span>
              </div>
              {nights > 0 && (
                <>
                  <div className="trip-price-row">
                    <span>
                      ₹{formatINR(listing.price)} × {nights} night{nights !== 1 ? "s" : ""}
                    </span>
                    <span>₹{formatINR(estimatedTotal)}</span>
                  </div>
                  <div className="trip-price-row">
                    <span>Service fee</span>
                    <span style={{ color: "#166534", fontWeight: 600 }}>Free</span>
                  </div>
                  <div className="trip-price-total">
                    <span>Total</span>
                    <span>₹{formatINR(estimatedTotal)}</span>
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              className="reserve-btn-luxe"
              disabled={submitting || nights <= 0}
            >
              <i className={`fa-solid ${submitting ? "fa-spinner fa-spin" : "fa-arrow-right"}`} />
              {submitting
                ? "Checking availability..."
                : nights > 0
                ? "Continue to Payment"
                : "Select dates to continue"}
            </button>

            <Link to={`/listings/${listing._id}`} className="btn-ghost mt-2">
              ← Back to Listing
            </Link>
          </form>
        </aside>
      </div>
    </div>
  );
}
