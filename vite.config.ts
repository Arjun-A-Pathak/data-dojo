import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(rootDir, 'src'),
      // Force the CJS build; the browser ESM export has no default export under Vite.
      'sql.js': path.resolve(rootDir, 'node_modules/sql.js/dist/sql-wasm.js'),
    },
  },
  optimizeDeps: {
    include: ['sql.js', 'nuqs', 'nuqs/adapters/react'],
    exclude: ['pyodide'],
    esbuildOptions: {
      // sql.js is CommonJS
    },
  },
  worker: {
    format: 'es',
  },
  assetsInclude: ['**/*.wasm'],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
})
