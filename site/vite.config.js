import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' = all links are relative, so the same build works on GitHub Pages
// (which serves the site from /where-big-tech-spends/) and anywhere else.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1200 }, // the 3D chunk is big but loads after the page
})
