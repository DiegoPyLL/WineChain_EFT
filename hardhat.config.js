// Hardhat compila y prueba el contrato. El despliegue se hace en Remix con MetaMask
// (docs/development/despliegue-remix.md), así que aquí no hay redes ni llaves.
import hardhatEthers from '@nomicfoundation/hardhat-ethers'
import hardhatEthersChaiMatchers from '@nomicfoundation/hardhat-ethers-chai-matchers'
import hardhatMocha from '@nomicfoundation/hardhat-mocha'
import hardhatNetworkHelpers from '@nomicfoundation/hardhat-network-helpers'
import { defineConfig } from 'hardhat/config'

export default defineConfig({
  plugins: [hardhatEthers, hardhatMocha, hardhatEthersChaiMatchers, hardhatNetworkHelpers],
  // Igual que Remix por defecto: sin optimizador y EVM cancun. Así el gas medido
  // aquí es el mismo que se ve al desplegar desde Remix.
  solidity: {
    version: '0.8.28',
    settings: { evmVersion: 'cancun' },
  },
  paths: {
    tests: { mocha: 'tests/contracts' },
  },
})
