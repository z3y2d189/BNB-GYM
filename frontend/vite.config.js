import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://bnb_gym_api.test',
        changeOrigin: true,
      },
      '/storage': {
        target: 'http://bnb_gym_api.test',
        changeOrigin: true,
      },
    },
  },
})
