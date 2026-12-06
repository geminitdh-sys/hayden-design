import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LanguageProvider } from "./context/LanguageContext";
import ProjectsGalleryPage from "./catalog/ProjectsGalleryPage";
import "./index.css";
import "./components/portrait-hero.css";
import "./catalog/catalog.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode><LanguageProvider><ProjectsGalleryPage /></LanguageProvider></StrictMode>,
);
