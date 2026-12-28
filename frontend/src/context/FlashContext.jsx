import React, { createContext, useContext, useState, useCallback, useRef } from "react";

const FlashContext = createContext(null);

export function FlashProvider({ children }) {
  const [flash, setFlash] = useState(null);
  const timerRef = useRef(null);

  const clearFlash = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFlash(null);
  }, []);

  const showFlash = useCallback((type, message) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFlash({ type, message });
    timerRef.current = setTimeout(() => {
      setFlash(null);
    }, 5000);
  }, []);

  const showSuccess = useCallback((msg) => showFlash("success", msg), [showFlash]);
  const showError = useCallback((msg) => showFlash("error", msg), [showFlash]);

  return (
    <FlashContext.Provider value={{ flash, showFlash, showSuccess, showError, clearFlash }}>
      {children}
    </FlashContext.Provider>
  );
}

export function useFlash() {
  const ctx = useContext(FlashContext);
  if (!ctx) throw new Error("useFlash must be used within FlashProvider");
  return ctx;
}
