import React, { useState, useEffect, useCallback, useRef } from "react";

export default function ImageGallery({ listing }) {
  const images = listing.images && listing.images.length > 0 ? listing.images : [];
  const [mobileIdx, setMobileIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const touchStartX = useRef(null);

  const isLightboxOpen = lightboxIdx !== null;

  const openLightbox = (index) => setLightboxIdx(index);
  const closeLightbox = () => setLightboxIdx(null);

  const stepLightbox = useCallback(
    (delta) => {
      if (images.length <= 1) return;
      setLightboxIdx((prev) => (prev + delta + images.length) % images.length);
    },
    [images.length]
  );

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isLightboxOpen, stepLightbox]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const deltaX = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(deltaX) > 40) {
      setMobileIdx((prev) =>
        deltaX > 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
      );
    }
    touchStartX.current = null;
  };

  if (images.length === 0) {
    return (
      <div
        className="mosaic-wrap d-flex align-items-center justify-content-center"
        style={{ height: 340, background: "var(--surface-warm)", fontSize: "3rem", color: "var(--ink-muted)" }}
      >
        <i className="fa-solid fa-house" />
      </div>
    );
  }

  const visibleImages = images.slice(0, 5);
  const gridCountClass = `count-${visibleImages.length}`;

  return (
    <>
      <div className="mosaic-wrap">
        {/* Desktop Asymmetric Photo Grid */}
        <div className={`mosaic-grid ${gridCountClass}`}>
          {visibleImages.map((img, i) => (
            <button
              key={img.filename || i}
              type="button"
              className="mosaic-tile"
              onClick={() => openLightbox(i)}
              aria-label={`View photo ${i + 1} of ${images.length}`}
            >
              <img src={img.url} alt={`${listing.title} — photo ${i + 1}`} />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="mosaic-show-all-btn"
          onClick={() => openLightbox(0)}
        >
          <i className={`fa-solid ${images.length > 1 ? "fa-grip" : "fa-expand"}`} />
          {images.length > 1 ? `Show all ${images.length} photos` : "View full photo"}
        </button>

        {/* Mobile Touch-Swipe Carousel */}
        <div
          className="mobile-gallery-carousel"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="mobile-gallery-track"
            style={{ transform: `translateX(-${mobileIdx * 100}%)` }}
          >
            {images.map((img, i) => (
              <img
                key={img.filename || i}
                src={img.url}
                className="mobile-gallery-slide"
                alt={`${listing.title} — photo ${i + 1}`}
                onClick={() => openLightbox(i)}
              />
            ))}
          </div>

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-nav gallery-prev"
                onClick={() => setMobileIdx((mobileIdx - 1 + images.length) % images.length)}
                aria-label="Previous photo"
              >
                &#8249;
              </button>
              <button
                type="button"
                className="gallery-nav gallery-next"
                onClick={() => setMobileIdx((mobileIdx + 1) % images.length)}
                aria-label="Next photo"
              >
                &#8250;
              </button>
              <span className="mobile-gallery-counter">
                {mobileIdx + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && (
        <div className="lightbox-backdrop" role="dialog" aria-modal="true" onClick={closeLightbox}>
          <div className="lightbox-top" onClick={(e) => e.stopPropagation()}>
            <span>
              <strong>{listing.title}</strong> &middot; {lightboxIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              className="lightbox-close"
              onClick={closeLightbox}
              aria-label="Close gallery"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>

          <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
            {images.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow prev"
                onClick={() => stepLightbox(-1)}
                aria-label="Previous photo"
              >
                <i className="fa-solid fa-chevron-left" />
              </button>
            )}

            <img
              src={images[lightboxIdx].url}
              alt={`${listing.title} — photo ${lightboxIdx + 1}`}
              className="lightbox-img"
            />

            {images.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow next"
                onClick={() => stepLightbox(1)}
                aria-label="Next photo"
              >
                <i className="fa-solid fa-chevron-right" />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="lightbox-thumbs" onClick={(e) => e.stopPropagation()}>
              {images.map((img, i) => (
                <button
                  key={img.filename || i}
                  type="button"
                  className={`lightbox-thumb-btn ${i === lightboxIdx ? "active" : ""}`}
                  onClick={() => setLightboxIdx(i)}
                >
                  <img src={img.url} alt={`Thumbnail ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
