import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { AppRoot } from "./App.jsx";

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<AppRoot />);
}
