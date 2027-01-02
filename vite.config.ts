import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import paket from './package.json' with { type: 'json' }

// GitHub Pages /<repo>/ altında, Vercel ve yerel geliştirme / altında sunar.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [vue()],
  define: { __SURUM__: JSON.stringify(paket.version) },
  build: {
    rolldownOptions: {
      output: {
        // Kendi sürümüyle değişen parçalar ayrı durur: yeni yayında yalnızca değişen dosya yeniden iner
        codeSplitting: {
          groups: [
            { name: 'vue', test: /node_modules\/(@vue|vue|vue-router|pinia)\// },
            { name: 'dizin', test: /uretilen\/dizin\.json/ },
          ],
        },
      },
    },
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'jsdom', include: ['test/birim/**/*.test.ts'] },
})
