import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  server: {
    // The site and the API share one address, so the browser treats them as one site
    proxy: { "/api": "http://localhost:3000" },
  },
});
