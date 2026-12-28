import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const { showSuccess, showError } = useFlash();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/listings";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      showSuccess("Welcome back to Travelance!");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showError(err.message || "Invalid username or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split-wrap">
      <div className="auth-split-card">
        <div className="auth-visual-panel">
          <div>
            <span className="hero-eyebrow">
              <i className="fa-regular fa-compass" />
              Travelance
            </span>
            <h2 className="auth-visual-title">
              Your next escape is <em>waiting.</em>
            </h2>
            <p style={{ fontSize: "0.92rem", color: "rgba(255,255,255,0.74)", lineHeight: 1.65 }}>
              Manage bookings, save your favorite stays, leave reviews, or host your own
              unique property with Travelance.
            </p>
          </div>
          <div style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.58)" }}>
            <i className="fa-solid fa-shield-halved me-2" style={{ color: "#ff8c76" }} />
            Secure session authentication &amp; Razorpay payments
          </div>
        </div>

        <div className="auth-form-panel">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-sub">Login to continue your journey</p>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="username" className="form-label">
                Username
              </label>
              <input
                id="username"
                type="text"
                className="form-control"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="password-field-wrap">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <i className={`fa-regular ${showPassword ? "fa-eye-slash" : "fa-eye"}`} />
                </button>
              </div>
            </div>

            <button type="submit" className="reserve-btn-luxe mt-2" disabled={submitting}>
              <i className="fa-solid fa-arrow-right-to-bracket" />
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <p
            style={{
              textAlign: "center",
              fontSize: "0.86rem",
              color: "var(--ink-muted)",
              marginTop: "1.4rem",
              marginBottom: 0,
            }}
          >
            Don&apos;t have an account?{" "}
            <Link to="/signup" style={{ color: "var(--brand)", textDecoration: "none", fontWeight: 600 }}>
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
