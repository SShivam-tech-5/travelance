import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { useWishlist } from "../utils/wishlist.js";

export default function Navbar() {
  const { currUser, logout } = useAuth();
  const { showSuccess, showError } = useFlash();
  const { wishlistIds } = useWishlist();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setDrawerOpen(false);
    navigate(`/listings/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setMenuOpen(false);
      setDrawerOpen(false);
      showSuccess("You are logged out!");
      navigate("/listings");
    } catch (err) {
      showError(err.message || "Logout failed.");
    }
  };

  return (
    <header className={`navbar-modern no-print ${scrolled ? "scrolled" : ""}`}>
      <div className="navbar-inner">
        <Link className="brand-mark" to="/listings" onClick={() => setDrawerOpen(false)}>
          <span className="brand-mark-icon">
            <i className="fa-regular fa-compass" />
          </span>
          <span className="brand-mark-text">
            Travel<span>ance</span>
          </span>
        </Link>

        {/* Desktop Search Pill */}
        <form className="nav-search-form desktop-only" role="search" onSubmit={handleSearch}>
          <input
            className="nav-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search destinations, villas, castles…"
            aria-label="Search destinations"
          />
          <button className="nav-search-submit" type="submit" aria-label="Search">
            <i className="fa-solid fa-magnifying-glass" />
          </button>
        </form>

        {/* Desktop Actions */}
        <div className="nav-actions">
          <Link className="nav-host-pill" to="/listings">
            Explore
          </Link>
          <Link className="nav-host-pill" to="/listings/new">
            <i className="fa-solid fa-house" />
            Host your home
          </Link>
          <Link className="nav-wishlist-pill" to="/wishlist" aria-label="Saved stays">
            <i className={`${wishlistIds.length > 0 ? "fa-solid" : "fa-regular"} fa-heart`} />
            <span>Saved</span>
            {wishlistIds.length > 0 && (
              <span className="nav-wishlist-count">{wishlistIds.length}</span>
            )}
          </Link>

          {!currUser ? (
            <Link to="/login" className="nav-login-pill">
              <i className="fa-solid fa-arrow-right-to-bracket" />
              Login
            </Link>
          ) : (
            <div className="user-dropdown-wrap" ref={dropdownRef}>
              <button
                type="button"
                className="nav-user-btn"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
              >
                <span className="nav-avatar">
                  {currUser.username.charAt(0).toUpperCase()}
                </span>
                <span>{currUser.username}</span>
                <i
                  className={`fa-solid fa-chevron-down`}
                  style={{ fontSize: "0.68rem", color: "var(--ink-muted)" }}
                />
              </button>

              <div className={`user-dropdown-menu ${menuOpen ? "open" : ""}`}>
                <Link
                  to="/listings/my-listings"
                  className="dropdown-item-custom"
                  onClick={() => setMenuOpen(false)}
                >
                  <i className="fa-solid fa-house-chimney" />
                  My Listings
                </Link>
                <div className="dropdown-divider-custom" />
                <Link
                  to="/my-bookings"
                  className="dropdown-item-custom"
                  onClick={() => setMenuOpen(false)}
                >
                  <i className="fa-solid fa-calendar-check" />
                  My Bookings
                </Link>
                <div className="dropdown-divider-custom" />
                <button
                  type="button"
                  className="dropdown-item-custom"
                  onClick={handleLogout}
                >
                  <i className="fa-solid fa-right-from-bracket" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="nav-mobile-toggle"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={drawerOpen}
        >
          <i className={`fa-solid ${drawerOpen ? "fa-xmark" : "fa-bars"}`} />
        </button>
      </div>

      {/* Mobile Search Bar */}
      <div className="nav-mobile-search">
        <form className="nav-search-form" role="search" onSubmit={handleSearch}>
          <input
            className="nav-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Where are you going?"
            aria-label="Search destinations"
          />
          <button className="nav-search-submit" type="submit" aria-label="Search">
            <i className="fa-solid fa-magnifying-glass" />
          </button>
        </form>
      </div>

      {/* Mobile Drawer */}
      <div className={`nav-mobile-drawer ${drawerOpen ? "open" : ""}`}>
        <Link to="/listings" className="nav-drawer-link" onClick={() => setDrawerOpen(false)}>
          <i className="fa-solid fa-compass" />
          Explore Stays
        </Link>
        <Link to="/wishlist" className="nav-drawer-link" onClick={() => setDrawerOpen(false)}>
          <i className="fa-solid fa-heart" />
          Saved Stays{wishlistIds.length > 0 ? ` (${wishlistIds.length})` : ""}
        </Link>
        <Link to="/listings/new" className="nav-drawer-link" onClick={() => setDrawerOpen(false)}>
          <i className="fa-solid fa-house" />
          Host your home
        </Link>
        {currUser ? (
          <>
            <Link
              to="/listings/my-listings"
              className="nav-drawer-link"
              onClick={() => setDrawerOpen(false)}
            >
              <i className="fa-solid fa-house-chimney" />
              My Listings
            </Link>
            <Link
              to="/my-bookings"
              className="nav-drawer-link"
              onClick={() => setDrawerOpen(false)}
            >
              <i className="fa-solid fa-calendar-check" />
              My Bookings
            </Link>
            <button type="button" className="nav-drawer-link" onClick={handleLogout}>
              <i className="fa-solid fa-right-from-bracket" />
              Logout ({currUser.username})
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-drawer-link" onClick={() => setDrawerOpen(false)}>
              <i className="fa-solid fa-arrow-right-to-bracket" />
              Login
            </Link>
            <Link to="/signup" className="nav-drawer-link" onClick={() => setDrawerOpen(false)}>
              <i className="fa-solid fa-user-plus" />
              Create Account
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
