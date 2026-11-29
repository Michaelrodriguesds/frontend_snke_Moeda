import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      // Front-end nunca usa URL absoluta — tudo passa por /api via proxy (dev)
      // Em produção, sirva o front atrás do mesmo domínio/reverse proxy do backend.
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        ws: true, // necessário para o jogo em tempo real (WebSocket)
      },
    },
  },
});
