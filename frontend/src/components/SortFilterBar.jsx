import React from "react";
import { getAverageRating } from "../utils/constants.js";

export function applySortAndFilter(listings, sortBy, maxPrice) {
  let result = [...listings];

  if (maxPrice && Number(maxPrice) > 0) {
    const cap = Number(maxPrice);
    result = result.filter((l) => l.price != null && Number(l.price) <= cap);
  }

  switch (sortBy) {
    case "price_asc":
      result.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      break;
    case "price_desc":
      result.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      break;
    case "rating_desc":
      result.sort((a, b) => {
        const ra = Number(getAverageRating(a.reviews).avg) || 0;
        const rb = Number(getAverageRating(b.reviews).avg) || 0;
        return rb - ra;
      });
      break;
    default:
      break;
  }

  return result;
}

export default function SortFilterBar({ sortBy, onSortChange, maxPrice, onMaxPriceChange }) {
  return (
    <div className="sort-filter-bar">
      <select
        className="filter-select-pill"
        value={maxPrice}
        onChange={(e) => onMaxPriceChange(e.target.value)}
        aria-label="Filter by maximum price"
      >
        <option value="">Any price</option>
        <option value="2000">Under ₹2,000</option>
        <option value="5000">Under ₹5,000</option>
        <option value="10000">Under ₹10,000</option>
        <option value="20000">Under ₹20,000</option>
      </select>

      <select
        className="filter-select-pill"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        aria-label="Sort listings"
      >
        <option value="featured">Sort: Featured</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="rating_desc">Top Rated</option>
      </select>
    </div>
  );
}
