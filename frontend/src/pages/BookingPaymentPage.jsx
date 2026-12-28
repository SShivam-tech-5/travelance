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
      showSuccess("Booking confirmed! Download your receipt.");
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
        theme: { color: "#e63946" },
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
      <div className="spinner-wrap">
        <div className="spinner-border spinner-border-sm text-danger" role="status" />
        <span>Loading booking summary...</span>
      </div>
    );
  }

  const { listing, nights, totalPrice } = preview;
  const thumbUrl =
    listing.images && listing.images.length > 0
      ? cloudinaryTransform(listing.images[0].url, "w_144,h_144,c_fill")
      : "";

  return (
    <div className="pay-page my-3">
      <div className="pay-shell">
        <BookingSteps activeStep={2} />
        <div className="bk-crumb">
          <Link to="/listings">Listings</Link>
          <span>›</span>
          <Link to={`/listings/${listing._id}`}>{listing.title}</Link>
          <span>›</span>
          <Link to={`/listings/${listing._id}/bookings/new`}>Dates</Link>
          <span>›</span>
          <span>Payment</span>
        </div>

        <h1 className="pay-title">Confirm &amp; Pay</h1>
        <p className="pay-subtitle">Review your booking and choose a payment method</p>

        <div className="summary-card">
          <div className="summary-top">
            {thumbUrl ? (
              <img src={thumbUrl} className="summary-img" alt={listing.title} />
            ) : (
              <div className="summary-img-ph">🏠</div>
            )}
            <div>
              <div className="summary-name">{listing.title}</div>
              <div className="summary-loc">
                📍 {listing.location}, {listing.country}
              </div>
            </div>
          </div>

          <div className="summary-dates">
            <div className="summary-dates-item">
              <div className="summary-dates-label">Check-in</div>
              <div className="summary-dates-val">{formatDate(checkIn)}</div>
            </div>
            <div className="summary-dates-item">
              <div className="summary-dates-label">Check-out</div>
              <div className="summary-dates-val">{formatDate(checkOut)}</div>
            </div>
            <div className="summary-dates-item">
              <div className="summary-dates-label">Nights</div>
              <div className="summary-dates-val">{nights}</div>
            </div>
          </div>

          <div className="summary-total">
            <div className="summary-total-label">
              ₹{formatINR(listing.price)} × {nights} night{nights !== 1 ? "s" : ""}
            </div>
            <div className="summary-total-amount">₹{formatINR(totalPrice)}</div>
          </div>
        </div>

        <div className="method-label-text">💳 Payment Method</div>
        <div className="method-grid">
          <button
            type="button"
            className={`method-card-btn ${paymentMethod === "cash" ? "active" : ""}`}
            onClick={() => setPaymentMethod("cash")}
          >
            <div className="method-icon">💵</div>
            <div className="method-name">Cash</div>
            <div className="method-desc">Pay at property on arrival</div>
          </button>

          <button
            type="button"
            className={`method-card-btn ${paymentMethod === "online" ? "active" : ""}`}
            onClick={() => setPaymentMethod("online")}
          >
            <div className="method-icon">💳</div>
            <div className="method-name">Online</div>
            <div className="method-desc">UPI, Card, Net Banking</div>
          </button>
        </div>

        {paymentMethod === "cash" ? (
          <button
            type="button"
            className="btn-primary-red"
            onClick={handleCashBooking}
            disabled={processing}
          >
            {processing ? "Confirming..." : "Confirm Booking →"}
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary-red"
            onClick={handleOnlinePayment}
            disabled={processing}
          >
            {processing ? "Processing..." : `Pay ₹${formatINR(totalPrice)} Securely →`}
          </button>
        )}

        <Link to={`/listings/${listing._id}/bookings/new`} className="btn-ghost">
          ← Change Dates
        </Link>

        <div className="secure-note">🔒 Secure &amp; encrypted payment</div>
      </div>
    </div>
  );
}
