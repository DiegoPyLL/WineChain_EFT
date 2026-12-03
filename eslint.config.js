// ESLint: las reglas recomendadas, con los globales de cada lugar donde corre
// el código. El sitio va en el navegador; los scripts de compilación, en Node; las
// pruebas, en Node con un DOM simulado; las del contrato, en Node con Mocha.
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'

export default defineConfig([
  globalIgnores(['dist', '.prerender', 'coverage', '.claude', 'artifacts', 'cache', 'types']),
  js.configs.recommended,
  {
    files: ['**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['tests/**/*.{js,jsx,mjs}'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Las pruebas del contrato corren en Node con Mocha (describe, it, before).
    files: ['tests/contracts/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.mocha } },
  },
])
