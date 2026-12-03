// Hardhat compila y prueba el contrato. El despliegue se hace en Remix con MetaMask
// (docs/development/despliegue-remix.md), así que aquí no hay redes ni llaves.
import hardhatEthers from '@nomicfoundation/hardhat-ethers'
import hardhatEthersChaiMatchers from '@nomicfoundation/hardhat-ethers-chai-matchers'
import hardhatMocha from '@nomicfoundation/hardhat-mocha'
import hardhatNetworkHelpers from '@nomicfoundation/hardhat-network-helpers'
import { defineConfig } from 'hardhat/config'

export default defineConfig({
  plugins: [hardhatEthers, hardhatMocha, hardhatEthersChaiMatchers, hardhatNetworkHelpers],
  // Igual que Remix con «Enable optimization» marcado (200 runs) y EVM cancun, así el
  // gas medido aquí es el que se ve al desplegar. Sin optimizador el contrato pesa
  // más de 24.576 bytes y ninguna red lo acepta (EIP-170).
  solidity: {
    version: '0.8.28',
    settings: { evmVersion: 'cancun', optimizer: { enabled: true, runs: 200 } },
  },
  paths: {
    tests: { mocha: 'tests/contracts' },
  },
})
