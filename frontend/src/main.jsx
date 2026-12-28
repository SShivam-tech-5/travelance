import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { FlashProvider } from "./context/FlashContext.jsx";
import { ConfigProvider } from "./context/ConfigContext.jsx";
import "./styles/style.css";
import "./styles/app-extras.css";
import "./styles/theme-upgrade.css";
import "./styles/booking-suite.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider>
        <FlashProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </FlashProvider>
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
