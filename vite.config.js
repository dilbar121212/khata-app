import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the same build works on GitHub Pages (/khata-app/) AND as a
// file:// offline asset inside the Android wrapper.
// format 'iife' (classic script, not ES module): module scripts are blocked
// from file:// in some WebViews, and a classic script also loads in jsdom
// for headless UI tests. No dynamic imports exist in this app.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: { format: 'iife' },
    },
  },
})
