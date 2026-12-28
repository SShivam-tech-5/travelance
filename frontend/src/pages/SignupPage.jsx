import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function SignupPage() {
  const { signup } = useAuth();
  const { showSuccess, showError } = useFlash();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signup(username.trim(), email.trim(), password);
      showSuccess("Welcome to Travelance!");
      navigate("/listings", { replace: true });
    } catch (err) {
      showError(err.message || "Signup failed.");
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
              <i className="fa-solid fa-sparkles" />
              Join Travelance
            </span>
            <h2 className="auth-visual-title">
              Discover places worth <em>remembering.</em>
            </h2>
            <p style={{ fontSize: "0.92rem", color: "rgba(255,255,255,0.74)", lineHeight: 1.65 }}>
              Create your free account to book stays instantly, download digital receipts,
              and share your own space with travellers worldwide.
            </p>
          </div>
          <div style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.58)" }}>
            <i className="fa-solid fa-check-circle me-2" style={{ color: "#6ee7b7" }} />
            Free to join &middot; Instant booking confirmation
          </div>
        </div>

        <div className="auth-form-panel">
          <h1 className="auth-title">Create account</h1>
          <p className="auth-sub">Start exploring in under a minute</p>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="username" className="form-label">
                Username
              </label>
              <input
                id="username"
                type="text"
                className="form-control"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                  placeholder="Create a password"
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
              <i className="fa-solid fa-user-plus" />
              {submitting ? "Creating account..." : "Sign Up"}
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
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--brand)", textDecoration: "none", fontWeight: 600 }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
