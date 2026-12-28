import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useFlash } from "../context/FlashContext.jsx";
import { cloudinaryTransform, formatDate, formatINR, getNights } from "../utils/constants.js";

function getCountdownLabel(checkIn, checkOut) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(checkIn);
  start.setHours(0, 0, 0, 0);
  const end = new Date(checkOut);
  end.setHours(0, 0, 0, 0);

  if (end < today) return "Completed";
  if (start <= today && end >= today) return "Ongoing stay";
  const diffDays = Math.ceil((start - today) / 86400000);
  if (diffDays === 1) return "Tomorrow";
  return `In ${diffDays} days`;
}

function TripCard({ booking, isPast = false, onCancel, cancelling }) {
  const nights = Math.max(1, getNights(booking.checkIn, booking.checkOut));
  const rawImg = booking.listing?.images?.[0]?.url || "";
  const imgUrl = rawImg
    ? cloudinaryTransform(
        rawImg,
        isPast ? "w_600,h_440,c_fill,e_grayscale" : "w_600,h_440,c_fill"
      )
    : "";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const canCancel = !isPast && new Date(booking.checkIn) > today;
  const countdown = getCountdownLabel(booking.checkIn, booking.checkOut);

  return (
    <article className={`trip-horiz-card ${isPast ? "past" : ""}`}>
      <div className="trip-horiz-media">
        {imgUrl ? (
          <img src={imgUrl} alt={booking.listing?.title || "Booked stay"} />
        ) : (
          <div className="d-flex align-items-center justify-content-center h-100" style={{ color: "var(--ink-muted)", fontSize: "2.2rem" }}>
            <i className="fa-solid fa-house" />
          </div>
        )}
        <span className="trip-countdown-pill">{countdown}</span>
      </div>

      <div className="trip-horiz-body">
        <div>
          <div className="trip-horiz-top">
            <div>
              <h3 className="trip-horiz-title">
                {booking.listing ? booking.listing.title : "Listing unavailable"}
              </h3>
              <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                <i className="fa-solid fa-location-dot me-1" style={{ color: "var(--brand)" }} />
                {booking.listing
                  ? `${booking.listing.location}, ${booking.listing.country}`
                  : "—"}
              </div>
            </div>

            <div className="trip-status-pills">
              {isPast ? (
                <span className="bk-badge bk-badge-done">Completed</span>
              ) : (
                <>
                  <span
                    className={`bk-badge ${
                      booking.paymentStatus === "paid" ? "bk-badge-paid" : "bk-badge-pending"
                    }`}
                  >
                    {booking.paymentStatus === "paid" ? "Paid" : "Pending"}
                  </span>
                  <span
                    className={`bk-badge ${
                      booking.paymentMethod === "online" ? "bk-badge-online" : "bk-badge-cash"
                    }`}
                  >
                    {booking.paymentMethod === "online" ? "Online" : "Cash"}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="trip-horiz-dates mt-3">
            <div className="trip-date-box">
              <div className="trip-date-box-label">Check-in</div>
              <div className="trip-date-box-val">{formatDate(booking.checkIn)}</div>
            </div>
            <div className="trip-date-box">
              <div className="trip-date-box-label">Check-out</div>
              <div className="trip-date-box-val">{formatDate(booking.checkOut)}</div>
            </div>
            <div className="trip-date-box">
              <div className="trip-date-box-label">Receipt #</div>
              <div className="trip-date-box-val" style={{ fontFamily: "DM Mono, monospace", fontSize: "0.78rem" }}>
                {booking.receiptNumber || "—"}
              </div>
            </div>
          </div>
        </div>

        <div className="trip-horiz-footer">
          <div>
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.5rem",
                fontWeight: 600,
                color: isPast ? "var(--ink-muted)" : "var(--ink)",
                fontVariantNumeric: "lining-nums tabular-nums",
              }}
            >
              ₹{formatINR(booking.totalPrice)}
            </span>
            <span style={{ fontSize: "0.82rem", color: "var(--ink-muted)", marginLeft: "0.4rem" }}>
              · {nights} night{nights !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {booking.listing?._id && (
              <Link to={`/listings/${booking.listing._id}`} className="btn btn-outline-ink btn-sm">
                View Stay
              </Link>
            )}
            <Link to={`/bookings/${booking._id}/receipt`} className="btn btn-outline-ink btn-sm">
              <i className="fa-solid fa-receipt me-1" />
              Receipt
            </Link>
            {canCancel && (
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={() => onCancel(booking._id)}
                disabled={cancelling === booking._id}
              >
                <i className="fa-solid fa-xmark me-1" />
                {cancelling === booking._id ? "Cancelling..." : "Cancel"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MyBookingsPage() {
  const { showSuccess, showError } = useFlash();
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [pastBookings, setPastBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);
  const [activeTab, setActiveTab] = useState("upcoming");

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

  const totalSpent = useMemo(
    () =>
      [...upcomingBookings, ...pastBookings].reduce(
        (sum, b) => sum + (Number(b.totalPrice) || 0),
        0
      ),
    [upcomingBookings, pastBookings]
  );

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

  const visibleList = activeTab === "upcoming" ? upcomingBookings : pastBookings;

  return (
    <div className="trips-page">
      <div className="section-bar mt-0">
        <div>
          <p
            style={{
              fontSize: "0.74rem",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--ink-muted)",
              marginBottom: "0.15rem",
            }}
          >
            Traveller Dashboard
          </p>
          <h1 className="section-bar-title">My Bookings</h1>
        </div>
        <Link to="/listings" className="btn btn-brand btn-sm">
          <i className="fa-solid fa-plus me-1" />
          Book New Stay
        </Link>
      </div>

      {/* Stats Strip */}
      <div className="trips-stats-row">
        <div className="trips-stat-card">
          <div className="trips-stat-icon">
            <i className="fa-solid fa-calendar-check" />
          </div>
          <div>
            <div className="trips-stat-value">{loading ? "—" : upcomingBookings.length}</div>
            <div className="trips-stat-label">Upcoming stays</div>
          </div>
        </div>
        <div className="trips-stat-card">
          <div className="trips-stat-icon">
            <i className="fa-solid fa-clock-rotate-left" />
          </div>
          <div>
            <div className="trips-stat-value">{loading ? "—" : pastBookings.length}</div>
            <div className="trips-stat-label">Past trips</div>
          </div>
        </div>
        <div className="trips-stat-card">
          <div className="trips-stat-icon">
            <i className="fa-solid fa-indian-rupee-sign" />
          </div>
          <div>
            <div className="trips-stat-value">{loading ? "—" : `₹${formatINR(totalSpent)}`}</div>
            <div className="trips-stat-label">Total booked</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="trips-tabs" role="tablist">
        <button
          type="button"
          className={`trips-tab-btn ${activeTab === "upcoming" ? "active" : ""}`}
          onClick={() => setActiveTab("upcoming")}
          role="tab"
          aria-selected={activeTab === "upcoming"}
        >
          Upcoming ({upcomingBookings.length})
        </button>
        <button
          type="button"
          className={`trips-tab-btn ${activeTab === "past" ? "active" : ""}`}
          onClick={() => setActiveTab("past")}
          role="tab"
          aria-selected={activeTab === "past"}
        >
          Past Stays ({pastBookings.length})
        </button>
      </div>

      {loading ? (
        <div>
          <div className="skeleton-box mb-3" style={{ height: 210, borderRadius: 22 }} />
          <div className="skeleton-box" style={{ height: 210, borderRadius: 22 }} />
        </div>
      ) : visibleList.length === 0 ? (
        <div className="no-results" style={{ background: "#fff", borderRadius: 22, border: "1px solid var(--border-subtle)" }}>
          <i className={`fa-solid ${activeTab === "upcoming" ? "fa-suitcase-rolling" : "fa-compass"}`} />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400, marginBottom: "0.4rem" }}>
            {activeTab === "upcoming" ? "No upcoming trips yet" : "No past trips yet"}
          </h3>
          <p style={{ color: "var(--ink-muted)" }}>
            {activeTab === "upcoming"
              ? "Discover handpicked stays across India and book your next getaway."
              : "Your completed stays and printable receipts will appear here."}
          </p>
          {activeTab === "upcoming" && (
            <Link to="/listings" className="btn btn-brand mt-3">
              Explore Stays
            </Link>
          )}
        </div>
      ) : (
        visibleList.map((booking) => (
          <TripCard
            key={booking._id}
            booking={booking}
            isPast={activeTab === "past"}
            onCancel={handleCancel}
            cancelling={cancelling}
          />
        ))
      )}
    </div>
  );
}
