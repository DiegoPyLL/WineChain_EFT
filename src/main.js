import './styles/main.css'

if (import.meta.env.DEV) {
  // En dev el root llega vacío: React pinta la página en el navegador. En
  // producción el HTML ya viene prerenderizado y Vite elimina este bloque.
  const { renderApp } = await import('./dev.jsx')
  renderApp()
}
