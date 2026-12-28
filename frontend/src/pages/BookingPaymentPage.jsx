import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { cloudinaryTransform, formatDate, formatINR } from "../utils/constants.js";
import BookingSteps from "../components/BookingSteps.jsx";

export default function BookingPaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { currUser } = useAuth();
  const config = useConfig();
  const { showSuccess, showError } = useFlash();

  const [preview, setPreview] = useState(location.state || null);
  const [loading, setLoading] = useState(!location.state);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [processing, setProcessing] = useState(false);

  const checkIn = preview?.checkIn || searchParams.get("checkIn") || "";
  const checkOut = preview?.checkOut || searchParams.get("checkOut") || "";

  useEffect(() => {
    if (preview) return;
    if (!checkIn || !checkOut) {
      navigate(`/listings/${id}/bookings/new`, { replace: true });
      return;
    }

    let active = true;
    setLoading(true);
    apiRequest(`/api/listings/${id}/bookings/preview`, {
      method: "POST",
      body: { checkIn, checkOut },
    })
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((err) => {
        if (active) {
          showError(err.message || "Could not load booking summary.");
          navigate(`/listings/${id}/bookings/new`, { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, checkIn, checkOut, preview, navigate, showError]);

  const handleCashBooking = async () => {
    setProcessing(true);
    try {
      const data = await apiRequest(`/api/listings/${id}/bookings/cash`, {
        method: "POST",
        body: { checkIn, checkOut },
      });
      showSuccess("Booking confirmed! Your digital receipt is ready.");
      navigate(`/bookings/${data.booking._id}/receipt`, { replace: true });
    } catch (err) {
      showError(err.message || "Could not confirm booking.");
    } finally {
      setProcessing(false);
    }
  };

  const handleOnlinePayment = async () => {
    if (!window.Razorpay) {
      showError("Payment gateway failed to load. Please refresh the page.");
      return;
    }

    setProcessing(true);
    try {
      const orderData = await apiRequest(`/api/listings/${id}/bookings/create-razorpay-order`, {
        method: "POST",
        body: { checkIn, checkOut },
      });

      const rzp = new window.Razorpay({
        key: orderData.keyId || preview.razorpayKeyId || config.razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Travelance",
        description: preview.listing.title,
        order_id: orderData.orderId,
        handler: async function (response) {
          try {
            const verified = await apiRequest(`/api/listings/${id}/bookings/verify-payment`, {
              method: "POST",
              body: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                checkIn,
                checkOut,
              },
            });
            showSuccess("Payment successful! Booking confirmed.");
            navigate(`/bookings/${verified.booking._id}/receipt`, { replace: true });
          } catch (verifyErr) {
            showError(verifyErr.message || "Payment verification failed!");
            setProcessing(false);
          }
        },
        prefill: {
          name: currUser?.username || "",
          email: currUser?.email || "",
        },
        theme: { color: "#e03c28" },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
      });
      rzp.open();
    } catch (err) {
      showError(err.message || "Something went wrong! Please try again.");
      setProcessing(false);
    }
  };

  if (loading || !preview) {
    return (
      <div className="booking-flow-page">
        <div className="skeleton-box mb-3" style={{ height: 40, width: "42%" }} />
        <div className="booking-flow-grid">
          <div className="skeleton-box" style={{ height: 340, borderRadius: 22 }} />
          <div className="skeleton-box" style={{ height: 340, borderRadius: 24 }} />
        </div>
      </div>
    );
  }

  const { listing, nights, totalPrice } = preview;
  const thumbUrl =
    listing.images && listing.images.length > 0
      ? cloudinaryTransform(listing.images[0].url, "w_260,h_200,c_fill")
      : "";

  const editDatesUrl = `/listings/${listing._id}/bookings/new?checkIn=${encodeURIComponent(
    checkIn
  )}&checkOut=${encodeURIComponent(checkOut)}`;

  return (
    <div className="booking-flow-page">
      <BookingSteps activeStep={2} />

      <nav className="show-breadcrumb" aria-label="Breadcrumb">
        <Link to="/listings">Explore</Link>
        <span>›</span>
        <Link to={`/listings/${listing._id}`}>{listing.title}</Link>
        <span>›</span>
        <Link to={editDatesUrl}>Dates</Link>
        <span>›</span>
        <span>Payment</span>
      </nav>

      <header className="booking-flow-header">
        <h1 className="booking-flow-title">
          Confirm &amp; pay<em>.</em>
        </h1>
        <p className="booking-flow-sub">
          Review your trip details and choose how you&apos;d like to pay.
        </p>
      </header>

      <div className="booking-flow-grid">
        {/* LEFT: Trip Details + Payment Options */}
        <div>
          <section className="bk-luxe-card">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h2 className="bk-luxe-card-title mb-0">Your trip details</h2>
              <Link to={editDatesUrl} className="btn btn-outline-ink btn-sm">
                <i className="fa-regular fa-pen-to-square me-1" />
                Edit dates
              </Link>
            </div>

            <div className="trip-date-pair mb-0">
              <div className="trip-date-box">
                <div className="trip-date-box-label">Check-in</div>
                <div className="trip-date-box-val">
                  {formatDate(checkIn, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
              <div className="trip-date-box">
                <div className="trip-date-box-label">Check-out</div>
                <div className="trip-date-box-val">
                  {formatDate(checkOut, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
            </div>
          </section>

          <section className="bk-luxe-card">
            <h2 className="bk-luxe-card-title">Choose payment method</h2>
            <p className="bk-luxe-card-sub">
              Every reservation includes instant confirmation and a digital receipt.
            </p>

            <div className="pay-option-list">
              <button
                type="button"
                className={`pay-option-card ${paymentMethod === "cash" ? "active" : ""}`}
                onClick={() => setPaymentMethod("cash")}
              >
                <div className="pay-option-icon">
                  <i className="fa-solid fa-money-bill-wave" />
                </div>
                <div>
                  <div className="pay-option-title">
                    Cash on arrival
                    <span className="pay-tag-chip">No advance</span>
                  </div>
                  <div className="pay-option-desc">
                    Reserve now and pay directly at the property during check-in.
                  </div>
                </div>
                <span className="pay-radio-dot" />
              </button>

              <button
                type="button"
                className={`pay-option-card ${paymentMethod === "online" ? "active" : ""}`}
                onClick={() => setPaymentMethod("online")}
              >
                <div className="pay-option-icon">
                  <i className="fa-solid fa-credit-card" />
                </div>
                <div>
                  <div className="pay-option-title">
                    Pay online via Razorpay
                    <span className="pay-tag-chip">UPI</span>
                    <span className="pay-tag-chip">Cards</span>
                    <span className="pay-tag-chip">NetBanking</span>
                  </div>
                  <div className="pay-option-desc">
                    Instant encrypted payment verification with a PAID receipt stamp.
                  </div>
                </div>
                <span className="pay-radio-dot" />
              </button>
            </div>
          </section>

          <section className="bk-luxe-card">
            <h2 className="bk-luxe-card-title">Guest protection</h2>
            <div className="guarantee-list">
              <div className="guarantee-item">
                <i className="fa-solid fa-shield-halved" />
                <span>Your payment is protected with HMAC-SHA256 server verification.</span>
              </div>
              <div className="guarantee-item">
                <i className="fa-solid fa-calendar-check" />
                <span>Free cancellation anytime before your check-in date.</span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT: Sticky Order Summary */}
        <aside>
          <div className="trip-summary-sticky">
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

            <div className="trip-price-rows" style={{ borderTop: "none", paddingTop: 0 }}>
              <div className="trip-price-row">
                <span>
                  ₹{formatINR(listing.price)} × {nights} night{nights !== 1 ? "s" : ""}
                </span>
                <span>₹{formatINR(totalPrice)}</span>
              </div>
              <div className="trip-price-row">
                <span>Booking &amp; service fee</span>
                <span style={{ color: "#166534", fontWeight: 600 }}>Free</span>
              </div>
              <div className="trip-price-row">
                <span>Payment method</span>
                <span style={{ fontWeight: 600 }}>
                  {paymentMethod === "online" ? "Online (Razorpay)" : "Cash on arrival"}
                </span>
              </div>
              <div className="trip-price-total">
                <span>Total (INR)</span>
                <span>₹{formatINR(totalPrice)}</span>
              </div>
            </div>

            {paymentMethod === "cash" ? (
              <button
                type="button"
                className="reserve-btn-luxe"
                onClick={handleCashBooking}
                disabled={processing}
              >
                <i className={`fa-solid ${processing ? "fa-spinner fa-spin" : "fa-circle-check"}`} />
                {processing ? "Confirming Booking..." : "Confirm Booking"}
              </button>
            ) : (
              <button
                type="button"
                className="reserve-btn-luxe"
                onClick={handleOnlinePayment}
                disabled={processing}
              >
                <i className={`fa-solid ${processing ? "fa-spinner fa-spin" : "fa-lock"}`} />
                {processing ? "Opening Checkout..." : `Pay ₹${formatINR(totalPrice)} Securely`}
              </button>
            )}

            <Link to={editDatesUrl} className="btn-ghost mt-2">
              ← Change Dates
            </Link>

            <div className="secure-note">
              <i className="fa-solid fa-lock" />
              Secure &amp; encrypted checkout
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
