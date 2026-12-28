import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useFlash } from "../context/FlashContext.jsx";
import { cloudinaryTransform, formatDate, formatINR, getNights } from "../utils/constants.js";

function BookingCard({ booking, isPast = false, onCancel, cancelling }) {
  const nights = Math.max(1, getNights(booking.checkIn, booking.checkOut));
  const rawImg = booking.listing?.images?.[0]?.url || "";
  const imgUrl = rawImg
    ? cloudinaryTransform(
        rawImg,
        isPast ? "w_600,h_360,c_fill,e_grayscale" : "w_600,h_360,c_fill"
      )
    : "";

  return (
    <div className={`bk-card ${isPast ? "past" : ""}`}>
      <div className="bk-img-wrap">
        {imgUrl ? (
          <img src={imgUrl} className="bk-img" alt={booking.listing?.title || "Listing"} />
        ) : (
          <div className="bk-img-ph" style={isPast ? { filter: "grayscale(1)" } : undefined}>
            🏠
          </div>
        )}
        <div className="bk-img-badges">
          {isPast ? (
            <span className="bk-badge bk-badge-done">🕓 Completed</span>
          ) : (
            <>
              <span
                className={`bk-badge ${
                  booking.paymentStatus === "paid" ? "bk-badge-paid" : "bk-badge-pending"
                }`}
              >
                {booking.paymentStatus === "paid" ? "✅ Paid" : "⏳ Pending"}
              </span>
              <span
                className={`bk-badge ${
                  booking.paymentMethod === "online" ? "bk-badge-online" : "bk-badge-cash"
                }`}
              >
                {booking.paymentMethod === "online" ? "💳 Online" : "💵 Cash"}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="bk-body">
        <div>
          <div className="bk-name" style={isPast ? { color: "#6b7280" } : undefined}>
            {booking.listing ? booking.listing.title : "Listing unavailable"}
          </div>
          <div className="bk-loc">
            📍{" "}
            {booking.listing
              ? `${booking.listing.location}, ${booking.listing.country}`
              : "—"}
          </div>
        </div>

        <div className="bk-dates">
          <div className="bk-date-chip">
            <span className="label">Check-in</span>
            <span className="value">{formatDate(booking.checkIn)}</span>
          </div>
          <div className="bk-date-chip">
            <span className="label">Check-out</span>
            <span className="value">{formatDate(booking.checkOut)}</span>
          </div>
        </div>

        <div className="bk-divider" />

        <div className="bk-footer">
          <div>
            <span
              className="bk-price"
              style={isPast ? { color: "#6b7280", fontSize: "1.05rem" } : undefined}
            >
              ₹{formatINR(booking.totalPrice)}
            </span>
            <span className="bk-nights">
              {nights} night{nights !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="bk-actions">
            <Link to={`/bookings/${booking._id}/receipt`} className="bk-btn-sm">
              🧾 Receipt
            </Link>
            {!isPast && (
              <button
                type="button"
                className="bk-btn-sm danger"
                onClick={() => onCancel(booking._id)}
                disabled={cancelling === booking._id}
              >
                {cancelling === booking._id ? "Cancelling..." : "✕ Cancel"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MyBookingsPage() {
  const { showSuccess, showError } = useFlash();
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [pastBookings, setPastBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const loadBookings = useCallback(async () => {
    try {
      const data = await apiRequest("/api/my-bookings");
      setUpcomingBookings(data.upcomingBookings || []);
      setPastBookings(data.pastBookings || []);
    } catch (err) {
      showError(err.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setCancelling(bookingId);
    try {
      await apiRequest(`/api/bookings/${bookingId}`, { method: "DELETE" });
      setUpcomingBookings((prev) => prev.filter((b) => b._id !== bookingId));
      showSuccess("Booking cancelled!");
    } catch (err) {
      showError(err.message || "Could not cancel booking.");
    } finally {
      setCancelling(null);
    }
  };

  if (loading) {
    return (
      <div className="spinner-wrap">
        <div className="spinner-border spinner-border-sm text-danger" role="status" />
        <span>Loading your bookings...</span>
      </div>
    );
  }

  return (
    <div className="mb-page my-3">
      <div className="mb-shell">
        <div className="mb-header">
          <h1 className="mb-title">
            My <span>Bookings</span>
          </h1>
          <Link to="/listings" className="mb-new-btn">
            + New Booking
          </Link>
        </div>

        <div className="section-head">
          <div className="section-head-dot" />
          <div className="section-head-text">Upcoming Stays</div>
          <div className="section-head-line" />
        </div>

        {upcomingBookings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏖️</div>
            <div className="empty-title">No upcoming bookings</div>
            <div className="empty-sub">Book a listing and it will appear here!</div>
            <Link to="/listings" className="btn-empty">
              Explore Listings
            </Link>
          </div>
        ) : (
          upcomingBookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              onCancel={handleCancel}
              cancelling={cancelling}
            />
          ))
        )}

        <div className="section-head" style={{ marginTop: "2rem" }}>
          <div className="section-head-dot grey" />
          <div className="section-head-text">Past Stays</div>
          <div className="section-head-line" />
        </div>

        {pastBookings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <div className="empty-title">No past bookings</div>
            <div className="empty-sub">Your completed trips will appear here</div>
          </div>
        ) : (
          pastBookings.map((booking) => (
            <BookingCard key={booking._id} booking={booking} isPast />
          ))
        )}
      </div>
    </div>
  );
}
