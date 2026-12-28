import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useFlash } from "../context/FlashContext.jsx";
import { formatDate, formatINR, getNights } from "../utils/constants.js";
import BookingSteps from "../components/BookingSteps.jsx";

export default function BookingReceiptPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showError } = useFlash();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/bookings/${bookingId}/receipt`)
      .then((data) => {
        if (active) setBooking(data.booking);
      })
      .catch((err) => {
        if (active) {
          showError(err.message || "Booking not found.");
          navigate("/my-bookings", { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId, navigate, showError]);

  if (loading) {
    return (
      <div className="spinner-wrap">
        <div className="spinner-border spinner-border-sm text-danger" role="status" />
        <span>Loading receipt...</span>
      </div>
    );
  }

  if (!booking) return null;

  const nights = Math.max(1, getNights(booking.checkIn, booking.checkOut));
  const pricePerNight = Math.round(booking.totalPrice / nights);

  return (
    <div className="rc-page my-3">
      <div className="rc-shell">
        <BookingSteps activeStep={3} />
        <div className="rc-actions no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="rc-btn rc-btn-primary"
          >
            🖨️ Print / Save PDF
          </button>
          <Link to="/my-bookings" className="rc-btn rc-btn-secondary">
            ← My Bookings
          </Link>
          {booking.listing?._id && (
            <Link to={`/listings/${booking.listing._id}`} className="rc-btn rc-btn-secondary">
              View Listing
            </Link>
          )}
        </div>

        <div className="receipt-wrapper">
          <div className="rc-header">
            <div className="rc-header-top">
              <div>
                <div className="rc-brand">🏠 Travelance</div>
                <div className="rc-brand-sub">Booking Receipt</div>
              </div>
              <div className="rc-receipt-no">
                <div className="rc-receipt-no-label">Receipt No.</div>
                <div className="rc-receipt-no-val">{booking.receiptNumber}</div>
                <div className="rc-receipt-date">
                  {formatDate(booking.createdAt, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>

            <div className="rc-status-row">
              {booking.paymentMethod === "online" ? (
                <span className="rc-method-badge rc-method-online">💳 Online Payment</span>
              ) : (
                <span className="rc-method-badge rc-method-cash">💵 Cash Payment</span>
              )}
              {booking.paymentStatus === "paid" ? (
                <span className="rc-stamp rc-stamp-paid">PAID</span>
              ) : (
                <span className="rc-stamp rc-stamp-pending">PENDING</span>
              )}
            </div>
          </div>

          <div className="rc-body">
            <div className="rc-section">
              <div className="rc-section-title">🏠 Property</div>
              <div className="rc-row">
                <span className="rc-row-label">Name</span>
                <span className="rc-row-val">
                  {booking.listing?.title || "Listing unavailable"}
                </span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Location</span>
                <span className="rc-row-val">
                  {booking.listing
                    ? `${booking.listing.location}, ${booking.listing.country}`
                    : "—"}
                </span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Category</span>
                <span className="rc-row-val">{booking.listing?.category || "—"}</span>
              </div>
            </div>

            <div className="rc-section">
              <div className="rc-section-title">👤 Guest</div>
              <div className="rc-row">
                <span className="rc-row-label">Name</span>
                <span className="rc-row-val">{booking.user?.username}</span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Email</span>
                <span className="rc-row-val">{booking.user?.email}</span>
              </div>
            </div>

            <div className="rc-section">
              <div className="rc-section-title">📅 Stay Details</div>
              <div className="rc-row">
                <span className="rc-row-label">Check-in</span>
                <span className="rc-row-val">
                  {formatDate(booking.checkIn, {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Check-out</span>
                <span className="rc-row-val">
                  {formatDate(booking.checkOut, {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Duration</span>
                <span className="rc-row-val">
                  {nights} {nights === 1 ? "night" : "nights"}
                </span>
              </div>
            </div>

            <div className="rc-section">
              <div className="rc-section-title">💳 Payment</div>
              <div className="rc-row">
                <span className="rc-row-label">Rate</span>
                <span className="rc-row-val">₹{formatINR(pricePerNight)} / night</span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Calculation</span>
                <span className="rc-row-val">
                  ₹{formatINR(pricePerNight)} × {nights}
                </span>
              </div>
              <div className="rc-row">
                <span className="rc-row-label">Method</span>
                <span className="rc-row-val">
                  {booking.paymentMethod === "online"
                    ? "💳 Online (Razorpay)"
                    : "💵 Cash at property"}
                </span>
              </div>
              {booking.razorpayPaymentId && (
                <div className="rc-row">
                  <span className="rc-row-label">Transaction ID</span>
                  <span className="rc-row-val mono">{booking.razorpayPaymentId}</span>
                </div>
              )}
            </div>

            <div className="rc-total">
              <div>
                <div className="rc-total-label">Total Amount</div>
                {booking.paymentMethod === "cash" ? (
                  <div className="rc-total-sub cash">⚠️ Pay at property</div>
                ) : (
                  <div className="rc-total-sub online">✅ Payment received</div>
                )}
              </div>
              <div className="rc-total-amount">₹{formatINR(booking.totalPrice)}</div>
            </div>

            <div className="rc-footer">
              <div>
                <div className="rc-booking-id-label">Booking ID</div>
                <div className="rc-booking-id">{booking._id}</div>
                <div className="rc-thanks">
                  Computer-generated receipt. Thank you for choosing Travelance! 🙏
                </div>
              </div>
              <div className="rc-qr">
                Receipt
                <br />#{booking.receiptNumber}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
