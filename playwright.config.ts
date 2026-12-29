import { defineConfig, devices } from '@playwright/test'
import { BUILD_URL, DEV_URL } from './browser/helpers'

export default defineConfig({
  testDir: 'browser',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: BUILD_URL,
    screenshot: 'only-on-failure',
    // browser/offline.spec.ts turns it on. Elsewhere it would download the whole app for every test.
    serviceWorkers: 'block',
    // Software WebGL, so scenes render the same way on machines without a GPU.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
  webServer: [
    {
      command: `npm run build && npx vite preview --strictPort --port ${new URL(BUILD_URL).port}`,
      url: BUILD_URL,
      reuseExistingServer: false,
    },
    {
      command: `npx vite --strictPort --port ${new URL(DEV_URL).port}`,
      url: DEV_URL,
      reuseExistingServer: false,
    },
  ],
})
