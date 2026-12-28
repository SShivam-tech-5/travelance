import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer no-print">
      <div className="footer-inner">
        <div className="footer-grid">
          <div>
            <div className="footer-brand-title">
              Travel<span>ance</span>
            </div>
            <p style={{ fontSize: "0.88rem", lineHeight: 1.65, maxWidth: "34ch" }}>
              Handpicked villas, mountain retreats, castles, and boutique stays designed
              for memorable journeys.
            </p>
          </div>

          <div>
            <div className="footer-heading">Explore</div>
            <ul className="footer-link-list">
              <li><Link to="/listings">All Stays</Link></li>
              <li><Link to="/listings/category/Trending">Trending</Link></li>
              <li><Link to="/listings/category/Mountain">Mountains</Link></li>
              <li><Link to="/listings/category/Amazing%20Pools">Amazing Pools</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Hosting</div>
            <ul className="footer-link-list">
              <li><Link to="/listings/new">List your home</Link></li>
              <li><Link to="/listings/my-listings">Manage listings</Link></li>
              <li><Link to="/my-bookings">My bookings</Link></li>
              <li><Link to="/wishlist">Saved stays</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Account</div>
            <ul className="footer-link-list">
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/signup">Sign up</Link></li>
              <li><Link to="/listings/category/Iconic%20cities">Iconic cities</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>&copy; {new Date().getFullYear()} Travelance Private Limited. Crafted for explorers.</div>
          <div className="footer-socials">
            <a href="#" aria-label="Facebook">
              <i className="fa-brands fa-square-facebook" />
            </a>
            <a href="#" aria-label="Instagram">
              <i className="fa-brands fa-square-instagram" />
            </a>
            <a href="#" aria-label="LinkedIn">
              <i className="fa-brands fa-square-linkedin" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
