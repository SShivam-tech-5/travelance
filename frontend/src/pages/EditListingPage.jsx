import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { CATEGORIES, cloudinaryTransform, formatINR } from "../utils/constants.js";
import ImageUploader from "../components/ImageUploader.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

const MAX_TITLE = 80;
const MAX_DESC = 600;

export default function EditListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currUser } = useAuth();
  const { showSuccess, showError } = useFlash();

  const [initialData, setInitialData] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    country: "",
    location: "",
    category: "",
  });
  const [existingImages, setExistingImages] = useState([]);
  const [deleteImages, setDeleteImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [newCoverUrl, setNewCoverUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (files.length === 0) {
      setNewCoverUrl("");
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setNewCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/listings/${id}`)
      .then((data) => {
        if (!active) return;
        const listing = data.listing;
        const ownerId = listing.owner?._id || listing.owner;
        if (currUser && String(ownerId) !== String(currUser._id)) {
          showError("You are not the owner of this listing.");
          navigate(`/listings/${id}`);
          return;
        }
        const loaded = {
          title: listing.title || "",
          description: listing.description || "",
          price: listing.price != null ? String(listing.price) : "",
          country: listing.country || "",
          location: listing.location || "",
          category: listing.category || "",
        };
        setInitialData(loaded);
        setForm(loaded);
        setExistingImages(Array.isArray(listing.images) ? listing.images : []);
      })
      .catch((err) => {
        if (active) {
          showError(err.message || "Listing not found.");
          navigate("/listings");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, currUser, navigate, showError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "title" && value.length > MAX_TITLE) return;
    if (name === "description" && value.length > MAX_DESC) return;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleDeleteExisting = (filename) => {
    setDeleteImages((prev) =>
      prev.includes(filename) ? prev.filter((f) => f !== filename) : [...prev, filename]
    );
  };

  const remainingExisting = useMemo(
    () => existingImages.filter((img) => !deleteImages.includes(img.filename)),
    [existingImages, deleteImages]
  );

  const totalPhotosAfterSave = remainingExisting.length + files.length;

  const liveCoverUrl =
    remainingExisting.length > 0
      ? cloudinaryTransform(remainingExisting[0].url, "w_640,h_480,c_fill,q_auto")
      : newCoverUrl;

  const numericPrice = Number(form.price) || 0;
  const gstPrice = numericPrice > 0 ? Math.round(numericPrice * 1.18) : 0;
  const estMonthly = numericPrice > 0 ? numericPrice * 12 : 0;

  const hasUnsavedChanges = useMemo(() => {
    if (!initialData) return false;
    const fieldsChanged = Object.keys(initialData).some((key) => form[key] !== initialData[key]);
    return fieldsChanged || deleteImages.length > 0 || files.length > 0;
  }, [initialData, form, deleteImages.length, files.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category) {
      showError("Please select a category.");
      return;
    }

    const formData = new FormData();
    formData.append("listing[title]", form.title.trim());
    formData.append("listing[description]", form.description.trim());
    formData.append("listing[price]", form.price);
    formData.append("listing[country]", form.country.trim());
    formData.append("listing[location]", form.location.trim());
    formData.append("listing[category]", form.category);
    deleteImages.forEach((filename) => {
      formData.append("deleteImages", filename);
    });
    files.forEach((file) => {
      formData.append("listing[images]", file);
    });

    setSubmitting(true);
    try {
      await apiRequest(`/api/listings/${id}`, {
        method: "PUT",
        body: formData,
      });
      showSuccess("Listing updated!");
      navigate(`/listings/${id}`);
    } catch (err) {
      showError(err.message || "Failed to update listing.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this listing?")) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/listings/${id}`, { method: "DELETE" });
      showSuccess("Listing deleted!");
      navigate("/listings/my-listings");
    } catch (err) {
      showError(err.message || "Failed to delete listing.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="host-studio-page">
        <div className="skeleton-box mb-3" style={{ height: 40, width: "42%" }} />
        <div className="host-studio-grid">
          <div>
            <div className="skeleton-box mb-3" style={{ height: 220, borderRadius: 22 }} />
            <div className="skeleton-box" style={{ height: 200, borderRadius: 22 }} />
          </div>
          <div className="skeleton-box" style={{ height: 340, borderRadius: 22 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="host-studio-page">
      <nav className="show-breadcrumb" aria-label="Breadcrumb">
        <Link to="/listings/my-listings">My Listings</Link>
        <span>›</span>
        <Link to={`/listings/${id}`}>{initialData?.title || "Listing"}</Link>
        <span>›</span>
        <span>Edit</span>
      </nav>

      <div className="host-studio-header">
        <div>
          <span className="host-studio-eyebrow">
            <i className="fa-solid fa-pen-to-square" />
            Host Studio
          </span>
          <h1 className="host-studio-title">
            Edit your listing<em>.</em>
          </h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "0.94rem", margin: 0 }}>
            Refresh your photos, details, category, or nightly rate anytime.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Link to={`/listings/${id}`} className="btn btn-outline-ink btn-sm">
            <i className="fa-regular fa-eye me-1" />
            View Live Page
          </Link>
          <Link to="/listings/my-listings" className="btn btn-outline-ink btn-sm">
            My Listings
          </Link>
        </div>
      </div>

      <div className="host-studio-grid">
        {/* LEFT: Structured Edit Form */}
        <form onSubmit={handleSubmit}>
          {/* 1. Property Details */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">01</div>
              <div>
                <h2 className="studio-section-title">Property Details</h2>
                <p className="studio-section-sub">Keep your title and description crisp and accurate.</p>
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
                  Remove outdated images or drag &amp; drop new photos to append.
                </p>
              </div>
            </div>

            {existingImages.length > 0 && (
              <div className="mb-4">
                <div className="field-label-row">
                  <label className="form-label mb-0">Current Photos</label>
                  <span className="field-char-count">
                    {remainingExisting.length} kept
                    {deleteImages.length > 0 ? ` · ${deleteImages.length} marked for removal` : ""}
                  </span>
                </div>

                <div className="existing-images-grid">
                  {existingImages.map((img) => {
                    const marked = deleteImages.includes(img.filename);
                    const isCover =
                      !marked && remainingExisting[0]?.filename === img.filename;
                    return (
                      <div
                        key={img.filename || img.url}
                        className={`existing-img-tile ${marked ? "marked-remove" : ""}`}
                      >
                        <img
                          src={cloudinaryTransform(img.url, "w_260,h_195,c_fill")}
                          alt="Existing listing"
                        />
                        {isCover && <span className="uploader-cover-badge">Cover</span>}
                        {img.filename && (
                          <button
                            type="button"
                            className={`existing-img-toggle ${marked ? "undo" : ""}`}
                            onClick={() => toggleDeleteExisting(img.filename)}
                            title={marked ? "Undo remove" : "Remove photo"}
                            aria-label={marked ? "Undo remove" : "Remove photo"}
                          >
                            <i className={`fa-solid ${marked ? "fa-rotate-left" : "fa-xmark"}`} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {deleteImages.length > 0 && (
                  <div className="form-text text-danger mt-2">
                    <i className="fa-solid fa-triangle-exclamation me-1" />
                    {deleteImages.length} photo{deleteImages.length > 1 ? "s" : ""} will be
                    permanently removed when you save changes.
                  </div>
                )}
              </div>
            )}

            <ImageUploader
              files={files}
              onChange={setFiles}
              label="Add New Photos (optional)"
            />
          </section>

          {/* 3. Category */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <div className="studio-step-badge">03</div>
              <div>
                <h2 className="studio-section-title">Category</h2>
                <p className="studio-section-sub">Choose the category that best describes your stay.</p>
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
                  Updating your location refreshes the map marker automatically.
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

          <div className="d-flex gap-2 flex-wrap">
            <button type="submit" className="reserve-btn-luxe flex-grow-1" disabled={submitting}>
              <i className={`fa-solid ${submitting ? "fa-spinner fa-spin" : "fa-floppy-disk"}`} />
              {submitting ? "Saving Changes..." : "Save Changes"}
            </button>
            <Link
              to={`/listings/${id}`}
              className="btn btn-outline-ink d-inline-flex align-items-center justify-content-center px-4"
            >
              Cancel
            </Link>
          </div>
        </form>

        {/* RIGHT: Sticky Live Preview + Status + Danger Zone */}
        <aside>
          <div className="studio-preview-sticky">
            <div className="studio-preview-card">
              <div className="studio-preview-label">
                <span>Live Card Preview</span>
                <span style={{ color: hasUnsavedChanges ? "#d97706" : "#16a34a" }}>
                  <i
                    className="fa-solid fa-circle me-1"
                    style={{ fontSize: "0.45rem", verticalAlign: "middle" }}
                  />
                  {hasUnsavedChanges ? "Unsaved changes" : "Up to date"}
                </span>
              </div>

              <div className="lcard" style={{ pointerEvents: "none" }}>
                <div className="lcard-media">
                  {liveCoverUrl ? (
                    <img src={liveCoverUrl} className="lcard-img" alt="Cover preview" />
                  ) : (
                    <div
                      className="d-flex flex-column align-items-center justify-content-center h-100"
                      style={{ color: "var(--ink-muted)", gap: "0.35rem" }}
                    >
                      <i className="fa-regular fa-image" style={{ fontSize: "2rem" }} />
                      <span style={{ fontSize: "0.78rem" }}>No photos selected</span>
                    </div>
                  )}
                  <div className="lcard-vignette" />
                  <span className="lcard-badge">{form.category || "Category"}</span>
                </div>

                <div className="lcard-info">
                  <div className="lcard-top-row">
                    <div className="lcard-title">
                      {form.title.trim() || "Untitled listing"}
                    </div>
                  </div>
                  <div className="lcard-loc">
                    <i className="fa-solid fa-location-dot" />
                    <span>
                      {form.location.trim() || "City"}
                      {form.country.trim() ? `, ${form.country.trim()}` : ""}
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

            <div className="studio-tip-box">
              <strong style={{ color: "var(--ink)" }}>
                <i className="fa-solid fa-images me-1" style={{ color: "var(--brand)" }} />
                Photo summary
              </strong>
              <div className="mt-2" style={{ fontSize: "0.82rem" }}>
                <div className="d-flex justify-content-between mb-1">
                  <span>Kept existing photos</span>
                  <strong>{remainingExisting.length}</strong>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span>New photos to upload</span>
                  <strong>{files.length}</strong>
                </div>
                {deleteImages.length > 0 && (
                  <div className="d-flex justify-content-between mb-1 text-danger">
                    <span>Marked for removal</span>
                    <strong>-{deleteImages.length}</strong>
                  </div>
                )}
                <div
                  className="d-flex justify-content-between pt-1 mt-1"
                  style={{ borderTop: "1px solid var(--border-subtle)" }}
                >
                  <span>Total after save</span>
                  <strong>{totalPhotosAfterSave}</strong>
                </div>
              </div>
            </div>

            <div
              className="studio-preview-card"
              style={{ borderColor: "#fecaca", background: "#fff7f7" }}
            >
              <div className="studio-preview-label" style={{ color: "#991b1b", marginBottom: "0.5rem" }}>
                <span>Danger Zone</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#7f1d1d", marginBottom: "0.75rem" }}>
                Deleting this listing will permanently remove it along with its reviews.
              </p>
              <button
                type="button"
                className="btn btn-danger-soft w-100"
                onClick={handleDeleteListing}
                disabled={deleting}
              >
                <i className="fa-solid fa-trash me-2" />
                {deleting ? "Deleting Listing..." : "Delete Listing"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
