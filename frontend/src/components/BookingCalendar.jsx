import React, { useMemo, useState } from "react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateStr(year, month, day) {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export default function BookingCalendar({
  checkIn,
  checkOut,
  bookedRanges,
  onSelectRange,
  onBlockedClick,
}) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const todayStr = useMemo(
    () => toDateStr(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const [viewYear, setViewYear] = useState(() =>
    checkIn ? Number(checkIn.slice(0, 4)) : today.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(() =>
    checkIn ? Number(checkIn.slice(5, 7)) - 1 : today.getMonth()
  );
  const [hoverDate, setHoverDate] = useState("");

  const isBooked = (dateStr) =>
    bookedRanges.some((r) => dateStr >= r.checkIn && dateStr < r.checkOut);

  const hasOverlap = (startStr, endStr) =>
    bookedRanges.some((r) => startStr < r.checkOut && endStr > r.checkIn);

  const isCurrentMonthOrEarlier =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth <= today.getMonth());

  const prevMonth = () => {
    if (isCurrentMonthOrEarlier) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handleDayClick = (dateStr) => {
    if (dateStr < todayStr) return;
    if (isBooked(dateStr)) {
      onBlockedClick?.("This date is already booked. Please choose another date.");
      return;
    }

    // Starting a new selection
    if (!checkIn || (checkIn && checkOut) || dateStr <= checkIn) {
      onSelectRange(dateStr, "");
      return;
    }

    // Completing range
    if (hasOverlap(checkIn, dateStr)) {
      onBlockedClick?.(
        "Your selected dates overlap an existing booking. Try picking a shorter stay or different start date."
      );
      return;
    }
    onSelectRange(checkIn, dateStr);
  };

  const previewEnd = checkOut || (checkIn && hoverDate && hoverDate > checkIn ? hoverDate : "");

  return (
    <div className="cal-shell">
      <div className="cal-header">
        <button
          type="button"
          className="cal-nav-btn"
          onClick={prevMonth}
          disabled={isCurrentMonthOrEarlier}
          aria-label="Previous month"
        >
          <i className="fa-solid fa-chevron-left" style={{ fontSize: "0.75rem" }} />
        </button>

        <div className="cal-month-title">{monthLabel}</div>

        <button
          type="button"
          className="cal-nav-btn"
          onClick={nextMonth}
          aria-label="Next month"
        >
          <i className="fa-solid fa-chevron-right" style={{ fontSize: "0.75rem" }} />
        </button>
      </div>

      <div className="cal-weekdays">
        {WEEKDAYS.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      <div className="cal-days-grid" onMouseLeave={() => setHoverDate("")}>
        {Array.from({ length: firstDayOffset }).map((_, i) => (
          <div key={`empty-${i}`} className="cal-day-empty" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const dateStr = toDateStr(viewYear, viewMonth, day);
          const past = dateStr < todayStr;
          const booked = !past && isBooked(dateStr);
          const isStart = dateStr === checkIn;
          const isEnd = dateStr === checkOut;
          const isSelected = isStart || isEnd;
          const isInRange =
            checkIn &&
            previewEnd &&
            dateStr > checkIn &&
            dateStr < previewEnd &&
            !hasOverlap(checkIn, previewEnd);
          const isToday = dateStr === todayStr;

          const classes = ["cal-day-btn"];
          if (past) classes.push("past");
          if (booked) classes.push("booked");
          if (isInRange) classes.push("in-range");
          if (isSelected) classes.push("selected");
          if (isToday) classes.push("today-dot");

          return (
            <button
              key={dateStr}
              type="button"
              className={classes.join(" ")}
              disabled={past || booked}
              onClick={() => handleDayClick(dateStr)}
              onMouseEnter={() => {
                if (checkIn && !checkOut && dateStr > checkIn && !booked) {
                  setHoverDate(dateStr);
                }
              }}
              aria-label={dateStr}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="cal-legend">
        <span className="cal-legend-item">
          <span
            className="cal-legend-swatch"
            style={{ background: "linear-gradient(135deg, #f15239, #c82f1b)" }}
          />
          Selected
        </span>
        <span className="cal-legend-item">
          <span className="cal-legend-swatch" style={{ background: "var(--brand-soft)" }} />
          Your stay
        </span>
        <span className="cal-legend-item">
          <span
            className="cal-legend-swatch"
            style={{
              background:
                "repeating-linear-gradient(-45deg, #e8dfd8, #e8dfd8 3px, #f7f2ed 3px, #f7f2ed 6px)",
            }}
          />
          Already booked
        </span>
      </div>
    </div>
  );
}
