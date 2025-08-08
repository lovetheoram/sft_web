import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://sanjeevpratap99209920.pythonanywhere.com/', // Your Django server
        changeOrigin: true,
      },
    },
  },
})
