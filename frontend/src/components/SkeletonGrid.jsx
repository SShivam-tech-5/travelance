import React from "react";

export default function SkeletonGrid({ count = 8 }) {
  return (
    <div className="listings-grid-modern mt-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx}>
          <div className="skeleton-box skeleton-card-img" />
          <div className="skeleton-box skeleton-line" style={{ width: "78%" }} />
          <div className="skeleton-box skeleton-line" style={{ width: "56%", height: 12 }} />
          <div className="skeleton-box skeleton-line" style={{ width: "40%", height: 14 }} />
        </div>
      ))}
    </div>
  );
}
