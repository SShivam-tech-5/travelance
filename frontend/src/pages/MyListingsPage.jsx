import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import ListingCard from "../components/ListingCard.jsx";
import SkeletonGrid from "../components/SkeletonGrid.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function MyListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showError } = useFlash();

  useEffect(() => {
    let active = true;
    apiRequest("/api/listings/my-listings")
      .then((data) => {
        if (active) setListings(data.listings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Failed to load your listings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showError]);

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
            Host Dashboard
          </p>
          <h1 className="section-bar-title">
            My Listings <span style={{ color: "var(--ink-muted)", fontWeight: 400, fontSize: "1.1rem" }}>({listings.length})</span>
          </h1>
        </div>
        <Link to="/listings/new" className="btn btn-brand">
          <i className="fa-solid fa-plus me-2" />
          Add Listing
        </Link>
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : listings.length === 0 ? (
        <div className="no-results">
          <i className="fa-solid fa-house-chimney" />
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 400 }}>
            No properties listed yet
          </h3>
          <p style={{ color: "var(--ink-muted)" }}>
            Start hosting and earn from travellers around the world.
          </p>
          <Link to="/listings/new" className="btn btn-brand mt-3">
            Create Your First Listing
          </Link>
        </div>
      ) : (
        <div className="listings-grid-modern">
          {listings.map((listing) => (
            <div key={listing._id}>
              <ListingCard listing={listing} />
              <div className="d-flex gap-2 mt-2">
                <Link
                  to={`/listings/${listing._id}/edit`}
                  className="btn btn-outline-ink btn-sm flex-fill"
                >
                  <i className="fa-solid fa-pen-to-square me-1" />
                  Edit
                </Link>
                <Link
                  to={`/listings/${listing._id}`}
                  className="btn btn-outline-ink btn-sm flex-fill"
                >
                  View Stay
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
