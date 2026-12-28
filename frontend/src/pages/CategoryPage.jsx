import React, { useEffect, useState, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import CategoryBar from "../components/CategoryBar.jsx";
import ListingCard from "../components/ListingCard.jsx";
import SkeletonGrid from "../components/SkeletonGrid.jsx";
import SortFilterBar, { applySortAndFilter } from "../components/SortFilterBar.jsx";
import { CATEGORY_ICON_MAP } from "../utils/constants.js";
import { useFlash } from "../context/FlashContext.jsx";

export default function CategoryPage() {
  const { category } = useParams();
  const decodedCategory = decodeURIComponent(category || "");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaxes, setShowTaxes] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [maxPrice, setMaxPrice] = useState("");
  const { showError } = useFlash();

  const displayedListings = useMemo(
    () => applySortAndFilter(listings, sortBy, maxPrice),
    [listings, sortBy, maxPrice]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/listings/category/${encodeURIComponent(decodedCategory)}`)
      .then((data) => {
        if (active) setListings(data.listings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Error fetching category listings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [decodedCategory, showError]);

  const iconClass = CATEGORY_ICON_MAP[decodedCategory] || "fa-solid fa-map-marker-alt";

  return (
    <div className="py-2">
      <CategoryBar
        activeCategory={decodedCategory}
        showTaxes={showTaxes}
        onToggleTaxes={setShowTaxes}
      />

      <div className="section-bar">
        <div className="d-flex align-items-center gap-3">
          <div
            style={{
              width: 46,
              height: 46,
              background: "linear-gradient(135deg, #f15239, #c82f1b)",
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: "1.25rem",
              boxShadow: "0 8px 18px rgba(224,60,40,0.28)",
            }}
          >
            <i className={iconClass} />
          </div>
          <div>
            <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-muted)" }}>
              Category
            </div>
            <h1 className="section-bar-title">{decodedCategory}</h1>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {!loading && listings.length > 0 && (
            <SortFilterBar
              sortBy={sortBy}
              onSortChange={setSortBy}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
            />
          )}
          <Link to="/listings" className="btn btn-outline-ink btn-sm">
            <i className="fa-solid fa-arrow-left me-1" />
            All stays
          </Link>
        </div>
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : displayedListings.length === 0 ? (
        <div className="no-results">
          <i className="fa-solid fa-face-frown-open" />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400, marginBottom: "0.5rem" }}>
            No listings found
          </h3>
          <p>
            {listings.length === 0 ? (
              <>There are no stays in the <strong>{decodedCategory}</strong> category yet.</>
            ) : (
              "No stays in this category match your price filter."
            )}
          </p>
          {listings.length === 0 ? (
            <Link to="/listings" className="btn btn-brand mt-3">
              Browse all stays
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
    </div>
  );
}
