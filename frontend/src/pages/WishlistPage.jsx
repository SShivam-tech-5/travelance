import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import ListingCard from "../components/ListingCard.jsx";
import SkeletonGrid from "../components/SkeletonGrid.jsx";
import { useWishlist } from "../utils/wishlist.js";
import { useFlash } from "../context/FlashContext.jsx";

export default function WishlistPage() {
  const { wishlistIds, toggleWishlist } = useWishlist();
  const { showSuccess, showError } = useFlash();
  const [allListings, setAllListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest("/api/listings")
      .then((data) => {
        if (active) setAllListings(data.listings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Failed to load saved stays.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showError]);

  const savedListings = useMemo(
    () => allListings.filter((item) => wishlistIds.includes(item._id)),
    [allListings, wishlistIds]
  );

  const handleClearAll = () => {
    if (!window.confirm("Remove all saved stays from your wishlist?")) return;
    [...wishlistIds].forEach((id) => toggleWishlist(id));
    showSuccess("Wishlist cleared.");
  };

  return (
    <div className="py-4">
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
            Your Collection
          </p>
          <h1 className="section-bar-title">
            Saved Stays{" "}
            {!loading && (
              <span style={{ color: "var(--ink-muted)", fontWeight: 400, fontSize: "1.1rem" }}>
                ({savedListings.length})
              </span>
            )}
          </h1>
        </div>

        <div className="d-flex align-items-center gap-2">
          {savedListings.length > 0 && (
            <button type="button" className="btn btn-outline-ink btn-sm" onClick={handleClearAll}>
              <i className="fa-regular fa-trash-can me-1" />
              Clear all
            </button>
          )}
          <Link to="/listings" className="btn btn-brand btn-sm">
            Explore more
          </Link>
        </div>
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : savedListings.length === 0 ? (
        <div className="no-results">
          <i className="fa-regular fa-heart" />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400, marginBottom: "0.5rem" }}>
            No saved stays yet
          </h3>
          <p style={{ color: "var(--ink-muted)" }}>
            Tap the heart icon on any stay to save it here for later.
          </p>
          <Link to="/listings" className="btn btn-brand mt-3">
            Start Exploring
          </Link>
        </div>
      ) : (
        <div className="listings-grid-modern">
          {savedListings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
