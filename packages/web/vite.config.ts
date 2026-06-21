import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Dev proxies the orchestrator API. Its port comes from ORCHESTRATOR_PORT (run.sh
// exports it; 8090 locally to dodge the Apache that holds 8080). Override target
// fully with VITE_API_BASE in the app for non-proxied (e.g. tunnel/Netlify) setups.
const api = `http://localhost:${process.env.ORCHESTRATOR_PORT ?? 8080}`;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/research": api,
      "/health": api,
      "/uploads": api,
    },
  },
});
