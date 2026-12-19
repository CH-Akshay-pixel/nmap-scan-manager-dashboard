import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const local = {
  host: "127.0.0.1",
  port: 5173,
  strictPort: true,
  proxy: { "/api": "http://127.0.0.1:8010" },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: local,
  preview: local,
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(recharts|d3-|victory-vendor)/.test(id)) return "charts"
        },
      },
    },
  },
})
