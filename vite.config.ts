import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { contentFiles } from './scripts/content-files.ts'
import { offline } from './scripts/offline.ts'

// The browser refuses to contact any host but the one that served the page (docs/privacy.md, P5).
// Blob and data URLs are local: three.js uses them to decode textures inside model files.
const contentPolicy = [
  "default-src 'self'",
  "connect-src 'self' blob: data:",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

// Build only, because the development server injects inline scripts.
const addContentPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentPolicy },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  // Relative URLs so the build runs from any path: GitHub Pages, a sub-folder or a USB drive.
  base: './',
  plugins: [addContentPolicy, contentFiles(), offline()],
  // Without this the development server finds the packages of test pages only when one opens, and then reloads
  // every open page. That breaks whichever browser test is running.
  optimizeDeps: { entries: ['*.html', 'browser/fixtures/*.html', 'docs/design/reference/*.html'] },
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: ['index.html', 'privacy.html'],
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three/ }] } },
    },
  },
})
