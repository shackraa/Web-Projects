/* Windows + TR: Inter Variable (opsz+wght, latin-ext). macOS/iOS: SF Pro via system stack. */
import "@fontsource-variable/inter/opsz.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { applyTheme, readTheme } from "./lib/theme";
import { StoreProvider } from "./state";

applyTheme(readTheme());

const useHash = import.meta.env.VITE_ROUTER === "hash";
const Router = useHash ? HashRouter : BrowserRouter;
const baseUrl = import.meta.env.BASE_URL;
const routerProps = useHash
  ? {}
  : baseUrl && baseUrl !== "/" && baseUrl !== "./"
    ? { basename: baseUrl.replace(/\/$/, "") }
    : {};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router {...routerProps}>
      <StoreProvider>
        <App />
      </StoreProvider>
    </Router>
  </StrictMode>,
);
