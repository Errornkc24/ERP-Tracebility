import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
          allowedHosts: [".ngrok-free.dev", ".ngrok-free.app", ".ngrok.io"],
          port: 5175,
          proxy: {
              '/api': {
                  target: 'http://localhost:3001',
                  changeOrigin: true
              }
          }
          
      },
      build: {
          outDir: 'dist',
          sourcemap: true
      }
})
