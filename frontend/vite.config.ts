import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl =
    process.env.VITE_BACKEND_URL || env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-recharts',
                test: /[\\/]node_modules[\\/](recharts|d3-.*|victory-vendor)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-motion',
                test: /[\\/]node_modules[\\/](motion|motion-dom|motion-utils)[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: backendUrl,
          changeOrigin: true,
        },
        '/media': {
          target: backendUrl,
          changeOrigin: true,
        },
      },
    },
  }
})
