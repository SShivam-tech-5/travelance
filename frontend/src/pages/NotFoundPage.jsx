import React from "react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="no-results py-5">
      <i className="fa-regular fa-compass" />
      <h1 className="page-heading mb-2">Page not found</h1>
      <p>The page you are looking for doesn&apos;t exist.</p>
      <Link to="/listings" className="btn btn-brand mt-3">
        Back to Explore
      </Link>
    </div>
  );
}
