import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { CATEGORIES, formatINR } from "../utils/constants.js";
import ImageUploader from "../components/ImageUploader.jsx";
import { useFlash } from "../context/FlashContext.jsx";

const MAX_TITLE = 80;
const MAX_DESC = 600;

export default function NewListingPage() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useFlash();

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    country: "",
    location: "",
    category: "",
  });
  const [files, setFiles] = useState([]);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (files.length === 0) {
      setCoverPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setCoverPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "title" && value.length > MAX_TITLE) return;
    if (name === "description" && value.length > MAX_DESC) return;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const numericPrice = Number(form.price) || 0;
  const gstPrice = numericPrice > 0 ? Math.round(numericPrice * 1.18) : 0;
  const estMonthly = numericPrice > 0 ? numericPrice * 12 : 0;

  const checklist = useMemo(
    () => [
      { label: "Catchy title", done: form.title.trim().length >= 3 },
      { label: "Property description", done: form.description.trim().length >= 15 },
      { label: "At least 1 photo", done: files.length > 0 },
      { label: "Category selected", done: Boolean(form.category) },
      { label: "Location & country", done: Boolean(form.location.trim() && form.country.trim()) },
      { label: "Nightly price set", done: numericPrice > 0 },
    ],
    [form, files.length, numericPrice]
  );

  const completedCount = checklist.filter((item) => item.done).length;
  const progressPct = Math.round((completedCount / checklist.length) * 100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      showError("Please upload at least one photo of your stay.");
      return;
    }
    if (!form.category) {
      showError("Please select a category for your stay.");
      return;
    }

    const formData = new FormData();
    formData.append("listing[title]", form.title.trim());
    formData.append("listing[description]", form.description.trim());
    formData.append("listing[price]", form.price);
    formData.append("listing[country]", form.country.trim());
    formData.append("listing[location]", form.location.trim());
    formData.append("listing[category]", form.category);
    files.forEach((file) => {
      formData.append("listing[images]", file);
    });

    setSubmitting(true);
    try {
      const data = await apiRequest("/api/listings", {
        method: "POST",
        body: formData,
      });
      if (data.warning) {
        showError(data.warning);
      } else {
        showSuccess("Your stay is now live on Travelance!");
      }
      navigate(data.listing?._id ? `/listings/${data.listing._id}` : "/listings");
    } catch (err) {
      showError(err.message || "Failed to create listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="host-studio-page">
      <div className="host-studio-header">
        <div>
          <span className="host-studio-eyebrow">
            <i className="fa-solid fa-house-chimney" />
            Host Studio
          </span>
          <h1 className="host-studio-title">
            List your home<em>.</em>
          </h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "0.94rem", margin: 0 }}>
            Turn your space into a destination. Preview how your listing looks as you build it.
          </p>
        </div>

        <Link to="/listings/my-listings" className="btn btn-outline-ink btn-sm">
          <i className="fa-solid fa-table-cells-large me-1" />
          My Listings
        </Link>
      </div>

      <div className="host-studio-grid">
        {/* LEFT: Structured Form */}
        <form onSubmit={handleSubmit}>
          {/* 1. Property Details */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">01</div>
              <div>
                <h2 className="studio-section-title">Property Details</h2>
                <p className="studio-section-sub">Give guests a clear, memorable introduction.</p>
              </div>
            </div>

            <div className="mb-4">
              <div className="field-label-row">
                <label htmlFor="title" className="form-label mb-0">
                  Listing Title
                </label>
                <span className="field-char-count">
                  {form.title.length}/{MAX_TITLE}
                </span>
              </div>
              <input
                id="title"
                name="title"
                type="text"
                className="form-control"
                placeholder="e.g. Cliffside Villa with Infinity Pool"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <div className="field-label-row">
                <label htmlFor="description" className="form-label mb-0">
                  Description
                </label>
                <span className="field-char-count">
                  {form.description.length}/{MAX_DESC}
                </span>
              </div>
              <textarea
                id="description"
                name="description"
                rows={4}
                className="form-control"
                placeholder="Highlight what makes your stay special — views, interiors, vibe, nearby attractions…"
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>
          </section>

          {/* 2. Photos */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">02</div>
              <div>
                <h2 className="studio-section-title">Photos</h2>
                <p className="studio-section-sub">
                  Upload up to 5 high-resolution images. Tap the star icon to pick your cover.
                </p>
              </div>
            </div>

            <ImageUploader
              files={files}
              onChange={setFiles}
              label="Upload Stay Photos"
              required
            />
          </section>

          {/* 3. Category Visual Grid */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">03</div>
              <div>
                <h2 className="studio-section-title">Choose a Category</h2>
                <p className="studio-section-sub">Helps travellers discover your stay faster.</p>
              </div>
            </div>

            <div className="cat-picker-grid" role="radiogroup" aria-label="Property category">
              {CATEGORIES.map((cat) => {
                const selected = form.category === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    className={`cat-picker-btn ${selected ? "selected" : ""}`}
                    onClick={() => setForm((prev) => ({ ...prev, category: cat.name }))}
                    aria-pressed={selected}
                  >
                    <i className={cat.icon} />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Location & Pricing */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">04</div>
              <div>
                <h2 className="studio-section-title">Location &amp; Pricing</h2>
                <p className="studio-section-sub">
                  We automatically map your stay location for guests.
                </p>
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-7">
                <label htmlFor="location" className="form-label">
                  City / Location
                </label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Manali, Himachal Pradesh"
                  value={form.location}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-5">
                <label htmlFor="country" className="form-label">
                  Country
                </label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  className="form-control"
                  placeholder="e.g. India"
                  value={form.country}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row g-3 align-items-end">
              <div className="col-md-5">
                <label htmlFor="price" className="form-label">
                  Price per night
                </label>
                <div className="price-input-group">
                  <span className="price-currency-prefix">₹</span>
                  <input
                    id="price"
                    name="price"
                    type="number"
                    min="0"
                    className="form-control"
                    placeholder="2500"
                    value={form.price}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="col-md-7">
                {numericPrice > 0 && (
                  <div className="earnings-hint-card mt-0">
                    <span>
                      <i className="fa-solid fa-receipt me-1" />
                      Guest sees <strong>₹{formatINR(gstPrice)}</strong> incl. GST
                    </span>
                    <span>
                      Est. <strong>₹{formatINR(estMonthly)}</strong> / 12 nights
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <button type="submit" className="reserve-btn-luxe" disabled={submitting}>
            <i className={`fa-solid ${submitting ? "fa-spinner fa-spin" : "fa-paper-plane"}`} />
            {submitting ? "Publishing Your Stay..." : "Publish Listing"}
          </button>
        </form>

        {/* RIGHT: Sticky Live Preview */}
        <aside>
          <div className="studio-preview-sticky">
            <div className="studio-preview-card">
              <div className="studio-preview-label">
                <span>Live Card Preview</span>
                <span style={{ color: "var(--brand)" }}>
                  <i className="fa-solid fa-circle me-1" style={{ fontSize: "0.45rem", verticalAlign: "middle" }} />
                  Real-time
                </span>
              </div>

              <div className="lcard" style={{ pointerEvents: "none" }}>
                <div className="lcard-media">
                  {coverPreviewUrl ? (
                    <img src={coverPreviewUrl} className="lcard-img" alt="Cover preview" />
                  ) : (
                    <div
                      className="d-flex flex-column align-items-center justify-content-center h-100"
                      style={{ color: "var(--ink-muted)", gap: "0.35rem" }}
                    >
                      <i className="fa-regular fa-image" style={{ fontSize: "2rem" }} />
                      <span style={{ fontSize: "0.78rem" }}>Cover photo preview</span>
                    </div>
                  )}
                  <div className="lcard-vignette" />
                  <span className="lcard-badge">{form.category || "Category"}</span>
                </div>

                <div className="lcard-info">
                  <div className="lcard-top-row">
                    <div className="lcard-title">
                      {form.title.trim() || "Your listing title"}
                    </div>
                    <span className="lcard-rating is-new">New</span>
                  </div>

                  <div className="lcard-loc">
                    <i className="fa-solid fa-location-dot" />
                    <span>
                      {form.location.trim() || "City"}
                      {form.country.trim() ? `, ${form.country.trim()}` : ", Country"}
                    </span>
                  </div>

                  <div className="lcard-price-row">
                    <span className="lcard-price">
                      ₹{numericPrice > 0 ? formatINR(numericPrice) : "0"}
                    </span>
                    <span className="lcard-night">/ night</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="studio-preview-card">
              <div className="studio-preview-label">
                <span>Readiness</span>
                <span>{progressPct}%</span>
              </div>
              <div className="studio-checklist-bar">
                <div
                  className="studio-checklist-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className={`studio-check-item ${item.done ? "done" : ""}`}
                >
                  <i
                    className={`fa-solid ${item.done ? "fa-circle-check" : "fa-circle"}`}
                  />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <div className="studio-tip-box">
              <strong style={{ color: "var(--ink)" }}>
                <i className="fa-solid fa-lightbulb me-1" style={{ color: "#f59e0b" }} />
                Host tip
              </strong>
              <p className="mb-0 mt-1">
                Listings with 3–5 bright photos and a specific location name (e.g.{" "}
                <em>&ldquo;Calangute, Goa&rdquo;</em>) get accurate map pins and look best in the
                Show Page mosaic gallery.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
