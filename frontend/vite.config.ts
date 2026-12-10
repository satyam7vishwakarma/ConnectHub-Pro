
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
    port: 5173,
    strictPort: true,
  },

  build: {
    target: "es2022",
    minify: true,
    cssCodeSplit: true,
    sourcemap: false,
    reportCompressedSize: true,
  },
});
