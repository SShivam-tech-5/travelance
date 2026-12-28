import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useFlash } from "../context/FlashContext.jsx";
import { formatDate, formatINR, getNights } from "../utils/constants.js";
import BookingSteps from "../components/BookingSteps.jsx";

export default function BookingReceiptPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useFlash();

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

  const handleCopyReceipt = async () => {
    if (!booking?.receiptNumber) return;
    try {
      await navigator.clipboard.writeText(booking.receiptNumber);
      showSuccess("Receipt number copied!");
    } catch {
      showError("Could not copy receipt number.");
    }
  };

  if (loading) {
    return (
      <div className="rc-luxe-page">
        <div className="skeleton-box" style={{ height: 520, borderRadius: 24 }} />
      </div>
    );
  }

  if (!booking) return null;

  const nights = Math.max(1, getNights(booking.checkIn, booking.checkOut));
  const pricePerNight = Math.round(booking.totalPrice / nights);

  return (
    <div className="rc-luxe-page">
      <BookingSteps activeStep={3} />

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3 no-print">
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-brand btn-sm"
          >
            <i className="fa-solid fa-print me-2" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleCopyReceipt}
            className="btn btn-outline-ink btn-sm"
          >
            <i className="fa-regular fa-copy me-1" />
            Copy Receipt #
          </button>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/my-bookings" className="btn btn-outline-ink btn-sm">
            <i className="fa-solid fa-arrow-left me-1" />
            My Bookings
          </Link>
          {booking.listing?._id && (
            <Link to={`/listings/${booking.listing._id}`} className="btn btn-outline-ink btn-sm">
              View Stay
            </Link>
          )}
        </div>
      </div>

      <div className="rc-luxe-wrapper">
        <div className="rc-luxe-header">
          <div className="rc-header-top flex-wrap gap-3">
            <div>
              <div className="rc-luxe-brand">
                <i className="fa-regular fa-compass" style={{ color: "#ff8c76" }} />
                Travel<span>ance</span>
              </div>
              <div className="rc-brand-sub">Official Booking Receipt</div>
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
              <span className="rc-method-badge rc-method-online">
                <i className="fa-solid fa-credit-card me-1" />
                Online Payment
              </span>
            ) : (
              <span className="rc-method-badge rc-method-cash">
                <i className="fa-solid fa-money-bill-wave me-1" />
                Cash on Arrival
              </span>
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
            <div className="rc-section-title">
              <i className="fa-solid fa-house me-2" style={{ color: "var(--brand)" }} />
              Property
            </div>
            <div className="rc-row">
              <span className="rc-row-label">Name</span>
              <span className="rc-row-val">{booking.listing?.title || "Listing unavailable"}</span>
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
            <div className="rc-section-title">
              <i className="fa-solid fa-user me-2" style={{ color: "var(--brand)" }} />
              Guest
            </div>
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
            <div className="rc-section-title">
              <i className="fa-solid fa-calendar-days me-2" style={{ color: "var(--brand)" }} />
              Stay Details
            </div>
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
            <div className="rc-section-title">
              <i className="fa-solid fa-receipt me-2" style={{ color: "var(--brand)" }} />
              Payment Summary
            </div>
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
                  ? "Online (Razorpay)"
                  : "Cash at property"}
              </span>
            </div>
            {booking.razorpayPaymentId && (
              <div className="rc-row">
                <span className="rc-row-label">Transaction ID</span>
                <span className="rc-row-val mono">{booking.razorpayPaymentId}</span>
              </div>
            )}
          </div>

          <div className="rc-luxe-total">
            <div>
              <div style={{ fontSize: "0.86rem", color: "rgba(255,255,255,0.68)" }}>
                Total Amount
              </div>
              <div
                style={{
                  fontSize: "0.78rem",
                  marginTop: "0.2rem",
                  color: booking.paymentMethod === "cash" ? "#fde68a" : "#6ee7b7",
                }}
              >
                <i
                  className={`fa-solid ${
                    booking.paymentMethod === "cash" ? "fa-clock" : "fa-circle-check"
                  } me-1`}
                />
                {booking.paymentMethod === "cash" ? "Pay at property" : "Payment received"}
              </div>
            </div>
            <div className="rc-luxe-total-amount">₹{formatINR(booking.totalPrice)}</div>
          </div>

          <div className="rc-footer">
            <div>
              <div className="rc-booking-id-label">Booking ID</div>
              <div className="rc-booking-id">{booking._id}</div>
              <div className="rc-thanks">
                Computer-generated receipt. Thank you for travelling with Travelance.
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
  );
}
