import React from "react";
import { Link } from "react-router-dom";
import { formatINR, getAverageRating, cloudinaryTransform } from "../utils/constants.js";
import { useWishlist } from "../utils/wishlist.js";
import { useFlash } from "../context/FlashContext.jsx";

export default function ListingCard({ listing, showTaxes = false }) {
  const { isSaved, toggleWishlist } = useWishlist();
  const { showSuccess } = useFlash();
  const saved = isSaved(listing._id);

  const rawUrl =
    listing.images && listing.images.length > 0
      ? listing.images[0].url
      : listing.image?.url || "";
  const imageUrl = rawUrl ? cloudinaryTransform(rawUrl, "w_640,h_480,c_fill,q_auto") : "";

  const { avg } = getAverageRating(listing.reviews);
  const displayPrice =
    listing.price != null
      ? showTaxes
        ? Math.round(listing.price * 1.18)
        : listing.price
      : null;

  const handleHeart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggleWishlist(listing._id);
    showSuccess(nowSaved ? "Saved to your wishlist!" : "Removed from wishlist.");
  };

  return (
    <Link to={`/listings/${listing._id}`} className="lcard">
      <div className="lcard-media">
        {imageUrl ? (
          <img src={imageUrl} className="lcard-img" alt={listing.title} loading="lazy" />
        ) : (
          <div
            className="d-flex align-items-center justify-content-center h-100"
            style={{ fontSize: "2.5rem", color: "var(--ink-muted)" }}
          >
            <i className="fa-solid fa-house" />
          </div>
        )}
        <div className="lcard-vignette" />
        <span className="lcard-badge">{listing.category}</span>
        <button
          type="button"
          className={`lcard-heart ${saved ? "saved" : ""}`}
          onClick={handleHeart}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <i className={`${saved ? "fa-solid" : "fa-regular"} fa-heart`} />
        </button>
      </div>

      <div className="lcard-info">
        <div className="lcard-top-row">
          <div className="lcard-title">{listing.title}</div>
          {avg ? (
            <span className="lcard-rating">
              <i className="fa-solid fa-star" />
              {avg}
            </span>
          ) : (
            <span className="lcard-rating is-new">New</span>
          )}
        </div>

        <div className="lcard-loc">
          <i className="fa-solid fa-location-dot" />
          <span>
            {listing.location}, {listing.country}
          </span>
        </div>

        <div className="lcard-price-row">
          {displayPrice != null ? (
            <>
              <span className="lcard-price">&#8377;{formatINR(displayPrice)}</span>
              <span className="lcard-night">/ night</span>
              {showTaxes && <span className="lcard-tax-pill">incl. GST</span>}
            </>
          ) : (
            <span className="lcard-night">Price not available</span>
          )}
        </div>
      </div>
    </Link>
  );
}
