import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Una sola entrada, index.html, que hace de plantilla para todas las páginas.
// No hay enrutador en el navegador: el prerender (scripts/generar-sitio.mjs)
// escribe un HTML por ruta, con su contenido ya pintado.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    // Ningún HTML lleva <link rel="modulepreload">: el polyfill sería peso muerto.
    modulePreload: { polyfill: false },
  },
  esbuild: {
    legalComments: 'none',
  },
  test: {
    include: ['tests/**/*.test.{js,jsx,mjs}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}', 'scripts/**/*.mjs'],
      // prerender.mjs es solo el punto de entrada de generar-sitio.mjs, sin lógica.
      exclude: ['scripts/prerender.mjs'],
      // La cobertura es del 100%: si baja, `pnpm test` falla.
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
})
