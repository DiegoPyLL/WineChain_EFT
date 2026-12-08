import { describe, expect, it } from 'vitest'

import { REDES, redPorChainId } from '../../src/dapp/redes.js'

describe('REDES', () => {
  it('Sepolia lee por un RPC con historial completo y enlaza a Etherscan', () => {
    expect(REDES.sepolia).toMatchObject({
      chainId: 11155111,
      rpcUrl: 'https://gateway.tenderly.co/public/sepolia',
      exploradorUrl: 'https://sepolia.etherscan.io',
    })
  })

  it('la red local de Hardhat no tiene explorador', () => {
    expect(REDES.local).toMatchObject({ chainId: 31337, rpcUrl: 'http://127.0.0.1:8545', exploradorUrl: '' })
  })

  it('cada red declara su moneda como la pide wallet_addEthereumChain', () => {
    for (const red of Object.values(REDES)) {
      expect(Object.keys(red.moneda).sort()).toEqual(['decimals', 'name', 'symbol'])
    }
  })
})

describe('redPorChainId', () => {
  it.each([
    [11155111, 'sepolia'],
    ['0xaa36a7', 'sepolia'],
    [31337n, 'local'],
    ['0x7a69', 'local'],
  ])('reconoce %s', (chainId, clave) => {
    expect(redPorChainId(chainId).clave).toBe(clave)
  })

  it.each([1, '0x1', undefined, null, '', 'sepolia', '0xzz'])('no reconoce %j', (chainId) => {
    expect(redPorChainId(chainId)).toBeNull()
  })
})
