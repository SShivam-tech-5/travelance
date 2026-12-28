import React from "react";

export function StarRatingDisplay({ rating }) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <div className="star-rating-display" aria-label={`Rated ${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <i
          key={star}
          className={`fa-solid fa-star ${star <= value ? "filled" : "empty"}`}
        />
      ))}
    </div>
  );
}

export function StarRatingInput({ value, onChange }) {
  return (
    <div className="star-input-row" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-btn ${star <= value ? "filled" : ""}`}
          onClick={() => onChange(star)}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
        >
          <i className="fa-solid fa-star" />
        </button>
      ))}
      <span className="ms-2" style={{ fontSize: "0.85rem", color: "var(--ink-muted)" }}>
        {value} / 5
      </span>
    </div>
  );
}
