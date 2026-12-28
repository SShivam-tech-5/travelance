import React from "react";

const STEPS = [
  { num: 1, label: "Dates" },
  { num: 2, label: "Payment" },
  { num: 3, label: "Receipt" },
];

export default function BookingSteps({ activeStep }) {
  return (
    <div className="booking-steps no-print" aria-label="Booking progress">
      {STEPS.map((step, i) => {
        const isDone = step.num < activeStep;
        const isActive = step.num === activeStep;
        return (
          <React.Fragment key={step.num}>
            <div className={`booking-step ${isDone ? "done" : isActive ? "active" : ""}`}>
              <span className="booking-step-num">
                {isDone ? <i className="fa-solid fa-check" style={{ fontSize: "0.65rem" }} /> : step.num}
              </span>
              <span>{step.label}</span>
            </div>
            {i < STEPS.length - 1 && <span className="booking-step-line" />}
          </React.Fragment>
        );
      })}
    </div>
  );
}
