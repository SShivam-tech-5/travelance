import React, { useEffect, useRef, useState } from "react";
import { useConfig } from "../context/ConfigContext.jsx";

export default function ListingMap({ listing }) {
  const mapContainerRef = useRef(null);
  const { mapToken } = useConfig();
  const [mapError, setMapError] = useState(false);

  const coordinates = listing?.geometry?.coordinates;
  const hasValidCoords =
    Array.isArray(coordinates) &&
    coordinates.length === 2 &&
    !(coordinates[0] === 0 && coordinates[1] === 0);

  useEffect(() => {
    setMapError(false);
    if (!mapToken || !hasValidCoords || !mapContainerRef.current || !window.maptilersdk) {
      return;
    }

    let map;
    try {
      window.maptilersdk.config.apiKey = mapToken;
      const preferredStyle =
        window.maptilersdk.MapStyle?.STREETS ||
        `https://api.maptiler.com/maps/streets-v2/style.json?key=${mapToken}`;

      map = new window.maptilersdk.Map({
        container: mapContainerRef.current,
        style: preferredStyle,
        center: coordinates,
        zoom: 10,
      });

      map.on("error", () => {
        // Keep map visible unless SDK completely fails to initialize
      });

      const popupEl = document.createElement("div");
      popupEl.style.padding = "2px 4px";
      const heading = document.createElement("h3");
      heading.style.fontSize = "0.95rem";
      heading.style.fontWeight = "600";
      heading.style.margin = "0 0 0.2rem";
      heading.textContent = listing.title || "Listing";
      const desc = document.createElement("p");
      desc.style.margin = "0";
      desc.style.fontSize = "0.78rem";
      desc.style.color = "#6b7280";
      desc.textContent = "Exact location is shared after booking confirmation.";
      popupEl.appendChild(heading);
      popupEl.appendChild(desc);

      const popup = new window.maptilersdk.Popup({ offset: 25 }).setDOMContent(popupEl);

      new window.maptilersdk.Marker({ color: "#e03c28" })
        .setLngLat(coordinates)
        .setPopup(popup)
        .addTo(map);
    } catch {
      setMapError(true);
    }

    return () => {
      if (map) map.remove();
    };
  }, [mapToken, listing?.title, coordinates?.[0], coordinates?.[1], hasValidCoords]);

  if (!mapToken || !hasValidCoords || mapError) {
    return (
      <div
        id="map"
        className="d-flex flex-column align-items-center justify-content-center text-center px-3"
        style={{ background: "var(--surface-warm)", color: "var(--ink-muted)", gap: "0.45rem" }}
      >
        <i className="fa-solid fa-map-location-dot" style={{ fontSize: "1.8rem", color: "var(--brand)" }} />
        <span style={{ fontWeight: 500, color: "var(--ink)" }}>
          {listing?.location}, {listing?.country}
        </span>
        <span style={{ fontSize: "0.82rem" }}>
          Interactive map preview is unavailable right now.
        </span>
      </div>
    );
  }

  return <div id="map" ref={mapContainerRef} />;
}
