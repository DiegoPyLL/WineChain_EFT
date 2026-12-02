import Inicio from './Inicio.jsx'
import NoEncontrada from './NoEncontrada.jsx'

// Cada ruta declarada en PAGINAS (lib/meta.js) necesita su componente aquí. Si
// falta, el prerender falla al construir y no en producción.
export const COMPONENTES = {
  '/': Inicio,
  '/404': NoEncontrada,
}
