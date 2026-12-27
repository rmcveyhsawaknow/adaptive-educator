import { installPortableFiles } from './app/portable'
import { failure, startApp } from './app/shell'
import { applyLook, el } from './ui'

const root = document.querySelector<HTMLElement>('#app')!

async function start() {
  if (import.meta.env.MODE === 'portable') installPortableFiles()
  if (location.hash === '#kit') {
    const { showGallery } = await import('./ui/gallery')
    return showGallery(root)
  }
  applyLook()
  await startApp(root)
}

// Reached only when the app itself cannot start, for example when saved progress cannot be opened.
start().catch((error: unknown) => {
  const { title, content } = failure(error)
  root.className = 'app-stopped'
  root.replaceChildren(el('main', { class: 'screen' }, el('h1', {}, title), ...content))
})
