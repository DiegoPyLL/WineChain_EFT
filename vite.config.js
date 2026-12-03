import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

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
    // Las pruebas del contrato las corre Hardhat (hardhat.config.js), no Vitest.
    exclude: [...configDefaults.exclude, 'tests/contracts/**'],
    coverage: {
      provider: 'v8',
      // coverage/ es de Hardhat (lcov.info y html/ del contrato): el sitio va aparte.
      reportsDirectory: 'coverage/sitio',
      include: ['src/**/*.{js,jsx}', 'scripts/**/*.mjs'],
      // prerender.mjs es solo el punto de entrada de generar-sitio.mjs, sin lógica.
      exclude: ['scripts/prerender.mjs'],
      // La cobertura es del 100%: si baja, `pnpm test` falla.
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
})
