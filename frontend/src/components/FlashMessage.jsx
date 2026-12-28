import React from "react";
import { useFlash } from "../context/FlashContext.jsx";

export default function FlashMessage() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;

  const isSuccess = flash.type === "success";
  return (
    <div className="row justify-content-center mt-3 no-print">
      <div className="col-md-8 col-lg-6">
        <div
          className={isSuccess ? "flash-success" : "flash-error"}
          role="alert"
          style={{ justifyContent: "space-between" }}
        >
          <span>
            <i
              className={`fa-solid ${isSuccess ? "fa-circle-check" : "fa-circle-exclamation"} me-2`}
            />
            {flash.message}
          </span>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={clearFlash}
            style={{ fontSize: "0.75rem" }}
          />
        </div>
      </div>
    </div>
  );
}
