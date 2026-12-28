import React, { createContext, useContext, useState, useEffect } from "react";
import { apiRequest } from "../api/client.js";

const ConfigContext = createContext({ mapToken: "", razorpayKeyId: "" });

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState({ mapToken: "", razorpayKeyId: "" });

  useEffect(() => {
    apiRequest("/api/config")
      .then((data) => setConfig({
        mapToken: data.mapToken || "",
        razorpayKeyId: data.razorpayKeyId || "",
      }))
      .catch(() => {});
  }, []);

  return (
    <ConfigContext.Provider value={config}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}
