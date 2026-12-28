import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import CategoryBar from "../components/CategoryBar.jsx";
import ListingCard from "../components/ListingCard.jsx";
import SkeletonGrid from "../components/SkeletonGrid.jsx";
import SortFilterBar, { applySortAndFilter } from "../components/SortFilterBar.jsx";
import { CATEGORIES, POPULAR_DESTINATIONS } from "../utils/constants.js";
import { useFlash } from "../context/FlashContext.jsx";

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaxes, setShowTaxes] = useState(false);
  const [heroQuery, setHeroQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [maxPrice, setMaxPrice] = useState("");
  const { showError } = useFlash();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest("/api/listings")
      .then((data) => {
        if (active) setListings(data.listings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Failed to load listings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showError]);

  const uniqueCountries = useMemo(() => {
    const set = new Set(listings.map((l) => l.country).filter(Boolean));
    return set.size;
  }, [listings]);

  const displayedListings = useMemo(
    () => applySortAndFilter(listings, sortBy, maxPrice),
    [listings, sortBy, maxPrice]
  );

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed) return;
    navigate(`/listings/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      {/* Editorial Hero Banner */}
      <section className="explore-hero">
        <div className="explore-hero-content">
          <div>
            <span className="hero-eyebrow">
              <i className="fa-solid fa-sparkles" />
              Curated stays across the globe
            </span>
            <h1 className="hero-headline">
              Find stays that feel <em>like a story.</em>
            </h1>
            <p className="hero-sub">
              Handpicked mountain cabins, heritage castles, coastal villas, and serene escapes
              with instant booking and verified hosts.
            </p>

            <form className="hero-search-bar" onSubmit={handleHeroSearch}>
              <i className="fa-solid fa-location-dot" style={{ color: "var(--brand)" }} />
              <input
                type="search"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Try Goa, Manali, Castle, or Pool…"
                aria-label="Search destination"
              />
              <button type="submit" className="hero-search-btn">
                Explore
              </button>
            </form>

            <div className="hero-chips">
              <span className="hero-chip-label">Popular:</span>
              {POPULAR_DESTINATIONS.map((dest) => (
                <Link
                  key={dest}
                  to={`/listings/search?q=${encodeURIComponent(dest)}`}
                  className="hero-dest-chip"
                >
                  {dest}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-stats-panel">
            <div className="hero-stat-card">
              <div className="hero-stat-value">{loading ? "—" : listings.length}</div>
              <div className="hero-stat-label">Curated Stays</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">{loading ? "—" : uniqueCountries || 1}</div>
              <div className="hero-stat-label">Countries</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">{CATEGORIES.length}</div>
              <div className="hero-stat-label">Stay Categories</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">100%</div>
              <div className="hero-stat-label">Secure Checkout</div>
            </div>
          </div>
        </div>
      </section>

      <CategoryBar showTaxes={showTaxes} onToggleTaxes={setShowTaxes} />

      <div className="section-bar">
        <div>
          <h2 className="section-bar-title">Explore extraordinary stays</h2>
          {!loading && (
            <span className="section-bar-meta">
              Showing {displayedListings.length} of {listings.length} listing
              {listings.length !== 1 ? "s" : ""}
              {showTaxes ? " · incl. 18% GST" : ""}
            </span>
          )}
        </div>
        {!loading && listings.length > 0 && (
          <SortFilterBar
            sortBy={sortBy}
            onSortChange={setSortBy}
            maxPrice={maxPrice}
            onMaxPriceChange={setMaxPrice}
          />
        )}
      </div>

      {loading ? (
        <SkeletonGrid count={8} />
      ) : displayedListings.length === 0 ? (
        <div className="no-results">
          <i className="fa-solid fa-house" />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
            {listings.length === 0 ? "No listings available yet" : "No stays match your filter"}
          </h3>
          <p>
            {listings.length === 0
              ? "Be the first to share your space on Travelance."
              : "Try increasing the max price filter or clearing your selection."}
          </p>
          {listings.length === 0 ? (
            <Link to="/listings/new" className="btn btn-brand mt-3">
              Create first listing
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-outline-ink mt-3"
              onClick={() => {
                setMaxPrice("");
                setSortBy("featured");
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="listings-grid-modern">
          {displayedListings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} showTaxes={showTaxes} />
          ))}
        </div>
      )}
    </>
  );
}
