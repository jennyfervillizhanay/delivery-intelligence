import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["recharts"],
          react: ["react", "react-dom", "react-router-dom"],
          data: ["@tanstack/react-query", "@tanstack/react-table"],
        },
      },
    },
  },
  server: { proxy: { "/api": { target: "http://127.0.0.1:8092" } } },
});
