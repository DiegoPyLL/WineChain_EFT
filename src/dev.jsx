import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { rutaDe } from './lib/ruta.js'
import { COMPONENTES } from './paginas/rutas.js'

// Solo se importa en dev (ver src/main.js). Vite responde index.html en toda
// ruta, así que la página se elige aquí por la dirección, igual que el prerender
// en build. Lo que no está en el mapa es la 404.
export function renderApp() {
  const Pagina = COMPONENTES[rutaDe(location.pathname)] ?? COMPONENTES['/404']
  flushSync(() => {
    createRoot(document.getElementById('root')).render(<Pagina />)
  })
}
