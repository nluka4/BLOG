import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The browser only talks to Vite; Vite passes API calls and images on to Express.
// That way both share one address, exactly like in production.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    fs: { allow: ['..'] },
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
})
