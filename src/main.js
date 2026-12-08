import './styles/main.css'

/**
 * Monta la DApp si la página la tiene. Se importa aparte para que solo /dapp
 * descargue su código (ethers y el árbol de Merkle): la portada no lo necesita.
 */
export async function montarDappSiExiste() {
  const raiz = document.querySelector('[data-dapp]')
  if (!raiz) return null
  const { iniciarDapp } = await import('./dapp/dapp.js')
  return iniciarDapp(raiz)
}

if (import.meta.env.DEV) {
  // En dev el root llega vacío: React pinta la página en el navegador. En
  // producción el HTML ya viene prerenderizado y Vite elimina este bloque.
  const { renderApp } = await import('./dev.jsx')
  renderApp()
}
await montarDappSiExiste()
