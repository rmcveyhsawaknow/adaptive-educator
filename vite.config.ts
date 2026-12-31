import { readFileSync } from 'node:fs'
import type { BuildOptions, Plugin } from 'vite'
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

/** The licenses of the packages inside the scripts ask for their text to go along. */
const packageLicenses: Plugin = {
  name: 'package-licenses',
  apply: 'build',
  generateBundle() {
    for (const name of ['three', 'katex', 'idb', 'zod'])
      this.emitFile({
        type: 'asset',
        fileName: `licenses/${name}.txt`,
        source: readFileSync(`node_modules/${name}/LICENSE`),
      })
    this.emitFile({
      type: 'asset',
      fileName: 'licenses/adaptive-educator.txt',
      source: readFileSync('LICENSE'),
    })
    // Data and pictures by others, with their credits
    this.emitFile({
      type: 'asset',
      fileName: 'licenses/THIRD-PARTY-NOTICES.md',
      source: readFileSync('THIRD-PARTY-NOTICES.md'),
    })
  },
}

/** Keeps the preview of a release out of search engines. See docs/release.md. */
const hidePreview: Plugin = {
  name: 'hide-preview',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }],
}

/** One plain script, because a page opened from a disk may not load modules. See scripts/build-portable.ts. */
const portableBuild = {
  chunkSizeWarningLimit: 2000,
  assetsInlineLimit: 0,
  cssCodeSplit: false,
  rolldownOptions: {
    input: 'index.html',
    output: { format: 'iife', codeSplitting: false },
    checks: { emptyImportMeta: false },
  },
} as const satisfies BuildOptions

export default defineConfig(({ mode }) => ({
  // Relative URLs so the build runs from any path: GitHub Pages, a sub-folder or a USB drive.
  base: './',
  plugins:
    mode === 'portable'
      ? [addContentPolicy, packageLicenses]
      : mode === 'preview'
        ? [addContentPolicy, packageLicenses, contentFiles(), hidePreview]
        : [addContentPolicy, packageLicenses, contentFiles(), offline()],
  // Without this the development server finds the packages of test pages only when one opens, and then reloads
  // every open page. That breaks whichever browser test is running.
  optimizeDeps: { entries: ['*.html', 'browser/fixtures/*.html', 'docs/design/reference/*.html'] },
  // Tests over all courses take 3 to 4 seconds on GitHub, and machines there can be twice as slow.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 },
  build:
    mode === 'portable'
      ? portableBuild
      : {
          chunkSizeWarningLimit: 800,
          // The security policy does not allow fonts inside a style sheet.
          assetsInlineLimit: 0,
          rolldownOptions: {
            input: ['index.html', 'privacy.html'],
            output: {
              codeSplitting: {
                groups: [
                  { name: 'three', test: /node_modules\/three\/(?!examples)/ },
                  // Several models of the work table need these. On their own, they do not bring the whole table along.
                  {
                    name: 'signs',
                    test: /src\/env\/equipment\/(plate|sign|writing)\.ts$/,
                    includeDependenciesRecursively: false,
                  },
                  {
                    name: 'arranging',
                    test: /src\/env\/equipment\/(arranging|museum-table)\.ts$/,
                    includeDependenciesRecursively: false,
                  },
                  {
                    name: 'arranging-models',
                    test: /src\/env\/equipment\/arranging-models\.ts$/,
                    includeDependenciesRecursively: false,
                  },
                ],
              },
            },
          },
        },
}))
