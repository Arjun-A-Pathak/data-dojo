import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Force the CJS build; the browser ESM export has no default export under Vite.
      'sql.js': path.resolve(rootDir, 'node_modules/sql.js/dist/sql-wasm.js'),
    },
  },
  optimizeDeps: {
    include: ['sql.js'],
    esbuildOptions: {
      // sql.js is CommonJS
    },
  },
  assetsInclude: ['**/*.wasm'],
})
