import React, { useEffect, useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import CategoryBar from "../components/CategoryBar.jsx";
import ListingCard from "../components/ListingCard.jsx";
import SkeletonGrid from "../components/SkeletonGrid.jsx";
import SortFilterBar, { applySortAndFilter } from "../components/SortFilterBar.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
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
    apiRequest(`/api/listings/search?q=${encodeURIComponent(query)}`)
      .then((data) => {
        if (active) setListings(data.listings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Search failed!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, showError]);

  return (
    <div className="py-2">
      <CategoryBar showTaxes={showTaxes} onToggleTaxes={setShowTaxes} />

      <div className="section-bar">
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
            Search results
          </p>
          <h1 className="section-bar-title">
            Stays matching <em style={{ color: "var(--brand)", fontStyle: "italic" }}>&ldquo;{query}&rdquo;</em>
          </h1>
        </div>
        {!loading && listings.length > 0 && (
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <span className="section-bar-meta">
              {displayedListings.length} place{displayedListings.length !== 1 ? "s" : ""} found
            </span>
            <SortFilterBar
              sortBy={sortBy}
              onSortChange={setSortBy}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
            />
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : displayedListings.length === 0 ? (
        <div className="no-results">
          <i className="fa-solid fa-magnifying-glass" />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400, marginBottom: "0.5rem" }}>
            No results found
          </h3>
          <p style={{ color: "var(--ink-muted)" }}>
            {listings.length === 0 ? (
              <>
                We couldn&apos;t find anything matching <strong>&ldquo;{query}&rdquo;</strong>.
                <br />
                Try a different destination, city, or category.
              </>
            ) : (
              "No search results match your max price filter."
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
