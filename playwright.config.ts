import { defineConfig } from '@playwright/test'

// Testler yayındaki adresin aynısında (GitHub Pages alt klasörü) derlenmiş siteye karşı koşar
const taban = process.env.VITE_BASE ?? '/'
export default defineConfig({
  testDir: 'test/uctan',
  fullyParallel: true,
  timeout: 40_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['github'], ['json', { outputFile: 'test-results/uctan.json' }], ['html', { open: 'never' }]]
    : 'list',
  use: {
    baseURL: `http://localhost:4817${taban}`,
    actionTimeout: 8000,
    navigationTimeout: 10_000,
    // Sürekli dönen arka plan test makinesini yormasın. Hareketi sınayan testler bunu kendileri açar.
    contextOptions: { reducedMotion: 'reduce' },
    // Saklanan dosyalar testleri birbirine karıştırmasın, çevrimdışı testi bunu kendisi açar
    serviceWorkers: 'block',
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'masaüstü', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    {
      name: 'telefon',
      use: { browserName: 'chromium', viewport: { width: 412, height: 892 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
    },
  ],
  webServer: { command: 'npx vite preview --port 4817 --strictPort', url: `http://localhost:4817${taban}`, reuseExistingServer: false },
})
