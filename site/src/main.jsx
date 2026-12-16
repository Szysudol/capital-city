import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/josefin-sans'
import './styles.css'

// After a new version goes live, a browser still holding the old page asks for 3D files that no longer
// exist. When that happens, load the page again (once) so it picks up the new version.
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('reloaded-for-update')) return
  sessionStorage.setItem('reloaded-for-update', '1')
  e.preventDefault()
  location.reload()
})
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('reloaded-for-update'), 30000))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
