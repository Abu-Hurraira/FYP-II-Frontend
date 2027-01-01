import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import addPagePlugin from "./addPagePlugin.js";
import addMatrixPlugin from "./addMatrixPlugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), addPagePlugin(), addMatrixPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  // Find and pre-bundle every library at start-up. Without this, the first visit to a page that uses
  // jspdf / xlsx / html2canvas made Vite stop, re-bundle and reload the whole page (very slow).
  optimizeDeps: {
    entries: ["src/**/*.jsx", "src/**/*.js"],
    include: ["react", "react-dom", "react-dom/client", "react-router-dom", "jspdf", "xlsx", "html2canvas"],
  },
  server: {
    port: 5173,
    open: true,
    // Pre-compile pages when "npm run dev" starts, so the first login / first page visit is fast.
    warmup: {
      clientFiles: ["./src/main.jsx", "./src/App.jsx", "./src/layouts/*.jsx", "./src/screens/**/*.jsx", "./src/components/**/*.jsx"],
    },
  },
});
