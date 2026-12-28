import React, { useEffect, useState, useRef } from "react";

const MAX_FILES = 5;

export default function ImageUploader({ files, onChange, label, required = false }) {
  const [previews, setPreviews] = useState([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  const addFiles = (incomingList) => {
    const validImages = Array.from(incomingList || []).filter((file) =>
      file.type.startsWith("image/")
    );
    if (validImages.length === 0) return;
    const merged = [...files, ...validImages].slice(0, MAX_FILES);
    onChange(merged);
  };

  const handleFileSelect = (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (files.length >= MAX_FILES) return;
    addFiles(e.dataTransfer.files);
  };

  const handleRemove = (index) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const handleSetCover = (index) => {
    if (index === 0) return;
    const next = [...files];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
  };

  const isFull = files.length >= MAX_FILES;

  return (
    <div className="mb-2">
      <div className="field-label-row">
        <label className="form-label mb-0">{label}</label>
        <span className="field-char-count">
          {files.length} / {MAX_FILES} photos
        </span>
      </div>

      <div
        className={`dropzone-box ${dragging ? "dragging" : ""} ${isFull ? "full" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!isFull && inputRef.current) inputRef.current.click();
        }}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isFull && inputRef.current) {
            e.preventDefault();
            inputRef.current.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isFull) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          className="d-none"
          accept="image/*"
          multiple
          onChange={handleFileSelect}
          required={required && files.length === 0}
        />

        <div className="dropzone-icon">
          <i className={`fa-solid ${isFull ? "fa-check" : "fa-cloud-arrow-up"}`} />
        </div>
        <div className="dropzone-title">
          {isFull
            ? "Maximum 5 photos added"
            : dragging
            ? "Drop your photos here"
            : "Drag & drop photos, or click to browse"}
        </div>
        <div className="dropzone-sub">
          {isFull
            ? "Remove a photo below if you'd like to swap one."
            : "JPG, PNG, or JPEG · First photo becomes the cover image"}
        </div>
      </div>

      {previews.length > 0 && (
        <div className="uploader-preview-grid">
          {previews.map((url, idx) => (
            <div key={url} className="uploader-preview-card">
              <img src={url} alt={`Preview ${idx + 1}`} />
              {idx === 0 && <span className="uploader-cover-badge">Cover</span>}
              <div className="uploader-card-actions">
                {idx > 0 && (
                  <button
                    type="button"
                    className="uploader-action-btn star"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetCover(idx);
                    }}
                    title="Set as cover photo"
                    aria-label="Set as cover photo"
                  >
                    <i className="fa-solid fa-star" />
                  </button>
                )}
                <button
                  type="button"
                  className="uploader-action-btn remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(idx);
                  }}
                  title="Remove photo"
                  aria-label="Remove photo"
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
