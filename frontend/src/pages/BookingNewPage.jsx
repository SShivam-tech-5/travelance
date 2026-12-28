import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { cloudinaryTransform, formatDate, formatINR, getNights } from "../utils/constants.js";
import { useFlash } from "../context/FlashContext.jsx";
import BookingSteps from "../components/BookingSteps.jsx";

export default function BookingNewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError } = useFlash();

  const [listing, setListing] = useState(null);
  const [existingBookings, setExistingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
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

  const handleCheckInChange = (e) => {
    const val = e.target.value;
    if (val && isDateBlocked(val)) {
      showError("This date is already booked! Please choose a different date.");
      setCheckIn("");
      return;
    }
    setCheckIn(val);
    if (checkOut && val && checkOut <= val) {
      setCheckOut("");
    }
  };

  const handleCheckOutChange = (e) => {
    const val = e.target.value;
    if (val && isDateBlocked(val)) {
      showError("This date is already booked! Please choose a different date.");
      setCheckOut("");
      return;
    }
    if (val && checkIn && hasRangeOverlap(checkIn, val)) {
      showError("Your selected range overlaps an existing booking! Please pick different dates.");
      setCheckOut("");
      return;
    }
    setCheckOut(val);
  };

  const minCheckOut = useMemo(() => {
    if (!checkIn) return todayStr;
    const next = new Date(checkIn);
    next.setDate(next.getDate() + 1);
    return next.toISOString().split("T")[0];
  }, [checkIn, todayStr]);

  const nights = getNights(checkIn, checkOut);
  const estimatedTotal = nights > 0 && listing ? nights * listing.price : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut) {
      showError("Please select both check-in and check-out dates.");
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
      <div className="spinner-wrap">
        <div className="spinner-border spinner-border-sm text-danger" role="status" />
        <span>Loading availability...</span>
      </div>
    );
  }

  if (!listing) return null;

  const thumbUrl =
    listing.images && listing.images.length > 0
      ? cloudinaryTransform(listing.images[0].url, "w_128,h_128,c_fill")
      : "";

  return (
    <div className="bk-page my-3">
      <div className="bk-shell">
        <BookingSteps activeStep={1} />
        <div className="bk-crumb">
          <Link to="/listings">Listings</Link>
          <span>›</span>
          <Link to={`/listings/${listing._id}`}>{listing.title}</Link>
          <span>›</span>
          <span>Book</span>
        </div>

        <h1 className="bk-title">Choose Your Dates</h1>
        <p className="bk-subtitle">Select check-in and check-out to continue</p>

        <div className="bk-listing-mini">
          {thumbUrl ? (
            <img src={thumbUrl} className="bk-listing-img" alt={listing.title} />
          ) : (
            <div className="bk-listing-img-ph">🏠</div>
          )}
          <div>
            <div className="bk-listing-name">{listing.title}</div>
            <div className="bk-listing-loc">
              📍 {listing.location}, {listing.country}
            </div>
            <div className="bk-listing-price">
              ₹{formatINR(listing.price)} <span>/ night</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bk-form-card">
            <div className="form-section-label">📅 Stay Duration</div>

            <div className="date-grid">
              <div className="date-field">
                <label htmlFor="checkIn">Check-in</label>
                <input
                  type="date"
                  id="checkIn"
                  min={todayStr}
                  value={checkIn}
                  onChange={handleCheckInChange}
                  required
                />
              </div>
              <div className="date-field">
                <label htmlFor="checkOut">Check-out</label>
                <input
                  type="date"
                  id="checkOut"
                  min={minCheckOut}
                  value={checkOut}
                  onChange={handleCheckOutChange}
                  required
                />
              </div>
            </div>

            {nights > 0 && (
              <div className="price-preview">
                <div>
                  <div className="price-preview-label">Estimated Total</div>
                  <div className="price-preview-nights">
                    {nights} {nights === 1 ? "night" : "nights"}
                  </div>
                </div>
                <div className="price-preview-total">₹{formatINR(estimatedTotal)}</div>
              </div>
            )}

            {existingBookings.length > 0 && (
              <div className="booked-alert">
                <div className="booked-alert-title">⚠️ Already booked dates</div>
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
          </div>

          <button type="submit" className="btn-primary-red" disabled={submitting}>
            {submitting ? "Checking availability..." : "Continue to Payment →"}
          </button>
          <Link to={`/listings/${listing._id}`} className="btn-ghost">
            ← Back to Listing
          </Link>
        </form>
      </div>
    </div>
  );
}
