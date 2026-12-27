import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative URLs so the build runs from any path: GitHub Pages, a sub-folder or a USB drive.
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three/ }] } },
    },
  },
})
