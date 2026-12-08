import { describe, expect, it } from 'vitest'

import { hashCertificado } from '../../src/dapp/certificado.js'

// El mismo valor que el contrato guarda en la demo de docs/development/despliegue-remix.md.
const HASH_DEMO = '0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e'

describe('hashCertificado', () => {
  it('da el SHA-256 del certificado de la demo, como bytes32', async () => {
    expect(await hashCertificado('Lote: 100 Cabernet 2023')).toBe(HASH_DEMO)
  })

  it('cambia con un solo carácter distinto', async () => {
    expect(await hashCertificado('Lote: 100 Cabernet 2024')).toBe(
      '0xc428bf80f105af1aab37999462f60273f49eaafd202d052308713dd91143e772',
    )
  })

  it('da el mismo hash sin importar los espacios de los bordes', async () => {
    expect(await hashCertificado('  Lote: 100 Cabernet 2023\n')).toBe(HASH_DEMO)
  })

  it('da el mismo hash con la tilde compuesta o descompuesta (NFC)', async () => {
    const compuesta = 'Carménère'
    const descompuesta = 'Carménère'
    expect(compuesta).not.toBe(descompuesta)
    expect(await hashCertificado(descompuesta)).toBe(await hashCertificado(compuesta))
  })

  it('da el SHA-256 conocido del texto vacío', async () => {
    expect(await hashCertificado('')).toBe('0xe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })

  it('trata el HTML como texto', async () => {
    expect(await hashCertificado('<script>alert(1)</script>')).toMatch(/^0x[0-9a-f]{64}$/)
  })
})
