import './styles/main.css';
import { iniciarDapp } from './dapp/dapp.js';

function montarDappSiExiste() {
  if (typeof document === 'undefined') return null;
  const contenedorDapp = document.querySelector('[data-dapp]');
  if (!contenedorDapp) return null;
  return iniciarDapp(contenedorDapp);
}

if (import.meta.env.DEV) {
  // En dev el root llega vacío: React pinta la página en el navegador. En
  // producción el HTML ya viene prerenderizado y Vite elimina este bloque.
  const { renderApp } = await import('./dev.jsx');
  await renderApp();
  montarDappSiExiste();
} else if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montarDappSiExiste, { once: true });
  } else {
    montarDappSiExiste();
  }
}

export { montarDappSiExiste };