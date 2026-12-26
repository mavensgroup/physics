import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
// The MAVENs group typeface, used on the home page only
import "@fontsource/fira-sans-extra-condensed/latin-300.css";
import "@fontsource/fira-sans-extra-condensed/latin-400.css";
import "@fontsource/fira-sans-extra-condensed/latin-700.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/ui.css";
import "./styles/shell.css";
import "./styles/pages.css";
import "./styles/lab.css";
import "./styles/questions.css";
import "./styles/notes.css";
import App from "./App";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root mount element");

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
