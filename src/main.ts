import { pickEnvironment } from './engine/environment'
import { supportsWebGL2 } from './env/support'

const status = document.querySelector<HTMLElement>('#status')!
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!

async function start() {
  if (location.hash === '#kit') {
    canvas.hidden = true
    const { showGallery } = await import('./ui/gallery')
    return showGallery(document.querySelector<HTMLElement>('#app')!)
  }
  if (!supportsWebGL2()) {
    canvas.hidden = true
    status.textContent = '3D is not available on this device, so the app is showing text only.'
    return
  }
  // three.js is loaded on demand so the first paint does not wait for it.
  const { mountPreview } = await import('./env/preview')
  const environment = pickEnvironment('book', { space: 'private' })
  mountPreview(canvas)
  status.textContent = `Preview of the ${environment.replace('-', ' ')}. The app is under construction.`
}

start().catch((error) => {
  console.error(error)
  canvas.hidden = true
  status.textContent = 'The 3D preview could not start, so the app is showing text only.'
})
