import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Uygulama } from "./app/Uygulama";
import "./styles/tokens.css";
import "./styles/uygulama.css";
import "./styles/hareket.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Uygulama />
  </StrictMode>,
);
