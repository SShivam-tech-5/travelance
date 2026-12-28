import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../utils/constants.js";

export default function CategoryBar({ activeCategory, showTaxes, onToggleTaxes }) {
  const scrollerRef = useRef(null);

  const scrollBy = (offset) => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  return (
    <div className="category-bar-wrap">
      <div className="category-scroller-outer">
        <button
          type="button"
          className="cat-scroll-arrow me-2"
          onClick={() => scrollBy(-280)}
          aria-label="Scroll categories left"
        >
          <i className="fa-solid fa-chevron-left" style={{ fontSize: "0.75rem" }} />
        </button>

        <div className="category-scroller" ref={scrollerRef}>
          <Link
            to="/listings"
            className={`cat-pill-link ${!activeCategory ? "active" : ""}`}
          >
            <i className="fa-solid fa-border-all" />
            <span>All Stays</span>
          </Link>

          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/listings/category/${encodeURIComponent(cat.name)}`}
              className={`cat-pill-link ${activeCategory === cat.name ? "active" : ""}`}
            >
              <i className={cat.icon} />
              <span>{cat.name}</span>
            </Link>
          ))}
        </div>

        <button
          type="button"
          className="cat-scroll-arrow ms-2"
          onClick={() => scrollBy(280)}
          aria-label="Scroll categories right"
        >
          <i className="fa-solid fa-chevron-right" style={{ fontSize: "0.75rem" }} />
        </button>
      </div>

      {typeof onToggleTaxes === "function" && (
        <div
          className="tax-toggle-modern"
          onClick={() => onToggleTaxes(!showTaxes)}
          role="presentation"
        >
          <div className="form-check form-switch mb-0 d-flex align-items-center gap-2">
            <input
              className="form-check-input mt-0"
              type="checkbox"
              role="switch"
              id="switchCheckDefault"
              checked={showTaxes}
              onChange={(e) => onToggleTaxes(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
            />
            <label
              className="form-check-label"
              htmlFor="switchCheckDefault"
              onClick={(e) => e.stopPropagation()}
            >
              Include 18% GST
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
