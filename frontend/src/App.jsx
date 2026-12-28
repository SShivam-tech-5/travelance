import React, { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import FlashMessage from "./components/FlashMessage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import BackToTop from "./components/BackToTop.jsx";

import ListingsPage from "./pages/ListingsPage.jsx";
import CategoryPage from "./pages/CategoryPage.jsx";
import SearchResultsPage from "./pages/SearchResultsPage.jsx";
import ListingDetailPage from "./pages/ListingDetailPage.jsx";
import NewListingPage from "./pages/NewListingPage.jsx";
import EditListingPage from "./pages/EditListingPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import BookingNewPage from "./pages/BookingNewPage.jsx";
import BookingPaymentPage from "./pages/BookingPaymentPage.jsx";
import BookingReceiptPage from "./pages/BookingReceiptPage.jsx";
import MyBookingsPage from "./pages/MyBookingsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main className="app-main container">
        <FlashMessage />
        <Routes>
          <Route path="/" element={<Navigate to="/listings" replace />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/listings/search" element={<SearchResultsPage />} />
          <Route path="/listings/category/:category" element={<CategoryPage />} />
          <Route
            path="/listings/new"
            element={
              <ProtectedRoute>
                <NewListingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings/my-listings"
            element={
              <ProtectedRoute>
                <MyListingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings/:id/edit"
            element={
              <ProtectedRoute>
                <EditListingPage />
              </ProtectedRoute>
            }
          />
          <Route path="/listings/:id" element={<ListingDetailPage />} />

          {/* Bookings */}
          <Route
            path="/listings/:id/bookings/new"
            element={
              <ProtectedRoute>
                <BookingNewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings/:id/bookings/payment"
            element={
              <ProtectedRoute>
                <BookingPaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/:bookingId/receipt"
            element={
              <ProtectedRoute>
                <BookingReceiptPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <BackToTop />
      <Footer />
    </>
  );
}
