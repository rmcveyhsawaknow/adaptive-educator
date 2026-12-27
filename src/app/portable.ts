// The portable edition runs from a folder or USB drive. A page opened that way may not read other files, so
// scripts/build-portable.ts puts them into files.js, and this hands them out. Other builds leave it out.
declare global {
  interface Window {
    /** Files by their path from the app's folder: text as it is, and pictures and models as data addresses. */
    portableFiles?: Record<string, string>
  }
}

const folder = () => new URL('./', document.baseURI).href.replace(/[?#].*$/, '')

/** Undefined for a file that is not part of files.js. */
function find(url: string): string | undefined {
  const base = folder()
  return url.startsWith(base)
    ? window.portableFiles?.[decodeURI(url.slice(base.length).replace(/[?#].*$/, ''))]
    : undefined
}

/** An address the page may draw from, also in 3D. */
export const portableAddress = (url: string): string => find(url) ?? url

/** Answers requests for the app's own files. */
export function installPortableFiles(): void {
  const { fetch } = window
  window.fetch = async (input, options) => {
    const url = input instanceof Request ? input.url : new URL(input, document.baseURI).href
    const file = find(url)
    if (file === undefined)
      return url.startsWith(folder()) ? new Response(null, { status: 404 }) : fetch(input, options)
    if (file.startsWith('data:')) return fetch(file, options)
    return new Response(file, { headers: { 'content-type': 'application/json' } })
  }
}
