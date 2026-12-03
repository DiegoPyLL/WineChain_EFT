import { StandardMerkleTree } from '@openzeppelin/merkle-tree'
import { expect } from 'chai'
import { network } from 'hardhat'

const { ethers, networkHelpers } = await network.create()
const { loadFixture, time } = networkHelpers
/** Da la interfaz con la que se reconocen los errores del contrato. */
const WineChain = await ethers.getContractFactory('WineChain')

const Rol = { Ninguno: 0, Vina: 1, Transportista: 2, Aduana: 3, Distribuidor: 4, Oraculo: 5 }
const Estado = { PendienteFirmas: 0, EnRuta: 1, Entregado: 2, Comprometido: 3, Cancelado: 4 }
const Modo = { Acepta: 0, Rechaza: 1, ConsumeGas: 2, Reentra: 3 }

const ID = 1n
const DIA = 86_400
const PLAZO_FIRMAS = 3_600n
const PLAZO_ENTREGA = 86_400n
const PRECIO = ethers.parseEther('1')
const HASH_CERTIFICADO = ethers.sha256(ethers.toUtf8Bytes('Lote: 100 Cabernet 2023'))
const LIMITE_EIP170 = 24_576
const UN_ANO = 365n * 86_400n

/** Seriales `<codigo>-00001` … `<codigo>-NNNNN`, como los arma la viña. */
function seriales(codigo, cantidad) {
  return Array.from({ length: cantidad }, (_, i) => `${codigo}-${String(i + 1).padStart(5, '0')}`)
}

function arbolDe(codigo, cantidad) {
  return StandardMerkleTree.of(
    seriales(codigo, cantidad).map((serial) => [serial]),
    ['string'],
  )
}

const ARBOL = arbolDe('GR2023A', 4)
const SERIAL = 'GR2023A-00001'
const PRUEBA = ARBOL.getProof([SERIAL])
const OTRO_ARBOL = arbolDe('CS2024B', 4)

// ─────────────────────────── Fixtures ───────────────────────────

async function desplegar() {
  const [consorcio, vina, transportista, aduana, distribuidor, oraculo, extrano] = await ethers.getSigners()
  const wineChain = await ethers.deployContract('WineChain', [PLAZO_FIRMAS, PLAZO_ENTREGA])
  const roles = [
    [vina, Rol.Vina],
    [transportista, Rol.Transportista],
    [aduana, Rol.Aduana],
    [distribuidor, Rol.Distribuidor],
    [oraculo, Rol.Oraculo],
  ]
  for (const [cuenta, rol] of roles) await wineChain.registrarParticipante(cuenta, rol)
  return { wineChain, consorcio, vina, transportista, aduana, distribuidor, oraculo, extrano }
}

/** Argumentos de crearLote en orden; `cambios` reemplaza los que se quieran probar. */
async function argumentosLote(c, cambios = {}) {
  const d = {
    codigo: 'GR2023A',
    cepa: 'Cabernet Sauvignon',
    botellas: 4,
    embotellado: (await time.latest()) - DIA,
    hashCertificado: HASH_CERTIFICADO,
    raizBotellas: ARBOL.root,
    transportista: c.transportista.address,
    aduana: c.aduana.address,
    distribuidor: c.distribuidor.address,
    precio: PRECIO,
    ...cambios,
  }
  return [
    d.codigo,
    d.cepa,
    d.botellas,
    d.embotellado,
    d.hashCertificado,
    d.raizBotellas,
    d.transportista,
    d.aduana,
    d.distribuidor,
    d.precio,
  ]
}

async function firmarTodos(c) {
  await c.wineChain.connect(c.transportista).firmar(ID)
  await c.wineChain.connect(c.aduana).firmar(ID)
  await c.wineChain.connect(c.distribuidor).firmar(ID, { value: PRECIO })
}

async function conLote() {
  const c = await desplegar()
  await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c)))
  return c
}

async function enRuta() {
  const c = await conLote()
  await firmarTodos(c)
  return c
}

/** Un cambio de manos completo: quien tiene la custodia la ofrece y el siguiente la recibe. */
async function traspasar(c, desde, hacia) {
  await c.wineChain.connect(desde).entregarCustodia(ID)
  await c.wineChain.connect(hacia).recibirCustodia(ID)
}

async function entregado() {
  const c = await enRuta()
  await traspasar(c, c.vina, c.transportista)
  await traspasar(c, c.transportista, c.aduana)
  await traspasar(c, c.aduana, c.distribuidor)
  return c
}

/** Un contrato que se porta mal al recibir Ether, registrado como viña del lote, que ya ofreció la custodia. */
async function receptorComoVina() {
  const c = await desplegar()
  const receptor = await ethers.deployContract('ReceptorMalicioso', [c.wineChain])
  await c.wineChain.registrarParticipante(receptor, Rol.Vina)
  await receptor.ejecutar(c.wineChain.interface.encodeFunctionData('crearLote', await argumentosLote(c)))
  await firmarTodos(c)
  await receptor.ejecutar(c.wineChain.interface.encodeFunctionData('entregarCustodia', [ID]))
  return { ...c, receptor }
}

/** Un contrato que se porta mal al recibir Ether, registrado como distribuidor del lote. */
async function receptorComoDistribuidor() {
  const c = await desplegar()
  const receptor = await ethers.deployContract('ReceptorMalicioso', [c.wineChain])
  await c.wineChain.registrarParticipante(receptor, Rol.Distribuidor)
  await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { distribuidor: receptor.target })))
  await c.wineChain.connect(c.transportista).firmar(ID)
  await c.wineChain.connect(c.aduana).firmar(ID)
  await receptor.ejecutar(c.wineChain.interface.encodeFunctionData('firmar', [ID]), { value: PRECIO })
  return { ...c, receptor }
}

function llamar(c, funcion, argumentos = []) {
  return c.receptor.ejecutar(c.wineChain.interface.encodeFunctionData(funcion, argumentos))
}

/** Lleva un lote cuya viña ya ofreció la custodia hasta la oferta al distribuidor. */
async function hastaElUltimoTraspaso(c) {
  await c.wineChain.connect(c.transportista).recibirCustodia(ID)
  await traspasar(c, c.transportista, c.aduana)
  await c.wineChain.connect(c.aduana).entregarCustodia(ID)
}

async function entregar(c) {
  await hastaElUltimoTraspaso(c)
  await c.wineChain.connect(c.distribuidor).recibirCustodia(ID)
}

async function ofrecido() {
  const c = await enRuta()
  await c.wineChain.connect(c.vina).entregarCustodia(ID)
  return c
}

// ─────────────────────────── Pruebas ───────────────────────────

describe('WineChain', () => {
  describe('despliegue', () => {
    it('fija los plazos, el consorcio y el bloque de despliegue', async () => {
      const [consorcio] = await ethers.getSigners()
      const wineChain = await ethers.deployContract('WineChain', [PLAZO_FIRMAS, PLAZO_ENTREGA])
      const recibo = await wineChain.deploymentTransaction().wait()
      expect(await wineChain.duracionFirmas()).to.equal(PLAZO_FIRMAS)
      expect(await wineChain.duracionEntrega()).to.equal(PLAZO_ENTREGA)
      expect(await wineChain.consorcio()).to.equal(consorcio.address)
      expect(await wineChain.bloqueDespliegue()).to.equal(BigInt(recibo.blockNumber))
      expect(await wineChain.totalLotes()).to.equal(0n)
    })

    it('el NFT se llama «WineChain Lote» con símbolo WCL y declara ERC-721', async () => {
      const { wineChain } = await loadFixture(desplegar)
      expect(await wineChain.name()).to.equal('WineChain Lote')
      expect(await wineChain.symbol()).to.equal('WCL')
      expect(await wineChain.supportsInterface('0x80ac58cd')).to.equal(true)
    })

    it('publica las constantes de la interfaz', async () => {
      const { wineChain } = await loadFixture(desplegar)
      expect(await wineChain.TEMP_MIN()).to.equal(120n)
      expect(await wineChain.TEMP_MAX()).to.equal(160n)
      expect(await wineChain.MAX_BOTELLAS()).to.equal(50_000n)
      expect(await wineChain.LARGO_MIN_CODIGO()).to.equal(3n)
      expect(await wineChain.LARGO_MAX_CODIGO()).to.equal(20n)
      expect(await wineChain.LARGO_MAX_CEPA()).to.equal(40n)
    })

    it('acepta plazos de exactamente 60 segundos', async () => {
      const wineChain = await ethers.deployContract('WineChain', [60, 60])
      expect(await wineChain.duracionFirmas()).to.equal(60n)
      expect(await wineChain.duracionEntrega()).to.equal(60n)
    })

    it('rechaza un plazo de firmas de 59 segundos', async () => {
      await expect(ethers.deployContract('WineChain', [59, 60])).to.be.revertedWithCustomError(WineChain, 'PlazoInvalido')
    })

    it('rechaza un plazo de entrega de 59 segundos', async () => {
      await expect(ethers.deployContract('WineChain', [60, 59])).to.be.revertedWithCustomError(WineChain, 'PlazoInvalido')
    })

    it('acepta plazos de exactamente 365 días', async () => {
      const wineChain = await ethers.deployContract('WineChain', [UN_ANO, UN_ANO])
      expect(await wineChain.duracionFirmas()).to.equal(UN_ANO)
      expect(await wineChain.duracionEntrega()).to.equal(UN_ANO)
    })

    const plazosLargos = {
      'de firmas de 365 días y un segundo': [UN_ANO + 1n, 60n],
      'de entrega de 365 días y un segundo': [60n, UN_ANO + 1n],
      'enorme, que no cabría en uint64': [ethers.MaxUint256, 60n],
    }
    for (const [caso, plazos] of Object.entries(plazosLargos)) {
      it(`rechaza un plazo ${caso}`, async () => {
        await expect(ethers.deployContract('WineChain', plazos)).to.be.revertedWithCustomError(WineChain, 'PlazoInvalido')
      })
    }

    it('rechaza Ether enviado directo, sin función de por medio', async () => {
      const { wineChain, extrano } = await loadFixture(desplegar)
      await expect(extrano.sendTransaction({ to: wineChain, value: 1n })).to.revert(ethers)
    })

    it('cabe en el límite de 24.576 bytes de EIP-170', async () => {
      const { wineChain } = await loadFixture(desplegar)
      const codigo = await ethers.provider.getCode(wineChain)
      expect(ethers.dataLength(codigo)).to.be.above(0).and.at.most(LIMITE_EIP170)
    })
  })

  describe('registrarParticipante', () => {
    it('asigna el rol y emite ParticipanteRegistrado', async () => {
      const { wineChain, extrano } = await loadFixture(desplegar)
      await expect(wineChain.registrarParticipante(extrano, Rol.Aduana))
        .to.emit(wineChain, 'ParticipanteRegistrado')
        .withArgs(extrano.address, Rol.Aduana)
      expect(await wineChain.rolDe(extrano)).to.equal(BigInt(Rol.Aduana))
    })

    it('solo el consorcio registra participantes', async () => {
      const { wineChain, vina, extrano } = await loadFixture(desplegar)
      await expect(wineChain.connect(vina).registrarParticipante(extrano, Rol.Vina))
        .to.be.revertedWithCustomError(WineChain, 'SoloConsorcio')
    })

    it('rechaza la dirección cero', async () => {
      const { wineChain } = await loadFixture(desplegar)
      await expect(wineChain.registrarParticipante(ethers.ZeroAddress, Rol.Vina)).to.be.revertedWithCustomError(WineChain, 'DireccionVacia')
    })

    it('Rol.Ninguno da de baja: la viña ya no puede crear lotes', async () => {
      const c = await loadFixture(desplegar)
      await c.wineChain.registrarParticipante(c.vina, Rol.Ninguno)
      expect(await c.wineChain.rolDe(c.vina)).to.equal(BigInt(Rol.Ninguno))
      await expect(c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c))))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.vina.address, Rol.Vina)
    })

    it('rechaza un rol fuera del enum', async () => {
      const { wineChain, extrano } = await loadFixture(desplegar)
      await expect(wineChain.registrarParticipante(extrano, 6)).to.revert(ethers)
    })
  })

  describe('crearLote', () => {
    it('crea el lote con la firma de la viña, el plazo de firmas y el NFT en su wallet', async () => {
      const c = await loadFixture(desplegar)
      const argumentos = await argumentosLote(c)
      expect(await c.wineChain.connect(c.vina).crearLote.staticCall(...argumentos)).to.equal(ID)

      const tx = c.wineChain.connect(c.vina).crearLote(...argumentos)
      await expect(tx)
        .to.emit(c.wineChain, 'LoteCreado')
        .withArgs(ID, c.vina.address, 'GR2023A', 4, PRECIO)
      await expect(tx).to.emit(c.wineChain, 'Firmado').withArgs(ID, c.vina.address, Rol.Vina)
      await expect(tx).to.emit(c.wineChain, 'Transfer').withArgs(ethers.ZeroAddress, c.vina.address, ID)

      const ahora = BigInt(await time.latest())
      const lote = await c.wineChain.lote(ID)
      expect(lote.codigo).to.equal('GR2023A')
      expect(lote.cepa).to.equal('Cabernet Sauvignon')
      expect(lote.botellas).to.equal(4n)
      expect(lote.embotellado).to.equal(BigInt(argumentos[3]))
      expect(lote.hashCertificado).to.equal(HASH_CERTIFICADO)
      expect(lote.raizBotellas).to.equal(ARBOL.root)
      expect([...lote.cadena]).to.deep.equal([
        c.vina.address,
        c.transportista.address,
        c.aduana.address,
        c.distribuidor.address,
      ])
      expect(lote.firmas).to.equal(1n)
      expect(lote.tramo).to.equal(0n)
      expect(lote.estado).to.equal(BigInt(Estado.PendienteFirmas))
      expect(lote.precio).to.equal(PRECIO)
      expect(lote.responsableFalla).to.equal(ethers.ZeroAddress)
      expect(lote.ultimaTemperatura).to.equal(0n)
      expect(lote.lecturas).to.equal(0n)
      expect(lote.plazo).to.equal(ahora + PLAZO_FIRMAS)
      expect(lote.enTraspaso).to.equal(false)
      expect(await c.wineChain.ownerOf(ID)).to.equal(c.vina.address)
      expect(await c.wineChain.totalLotes()).to.equal(1n)
    })

    it('numera los lotes en orden: el segundo es el 2', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { codigo: 'CS2024B' })))
      expect(await c.wineChain.totalLotes()).to.equal(2n)
      expect(await c.wineChain.ownerOf(2n)).to.equal(c.vina.address)
    })

    for (const cuenta of ['transportista', 'distribuidor', 'oraculo', 'extrano', 'consorcio']) {
      it(`rechaza que lo cree la cuenta ${cuenta}, que no es viña`, async () => {
        const c = await loadFixture(desplegar)
        await expect(c.wineChain.connect(c[cuenta]).crearLote(...(await argumentosLote(c))))
          .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
          .withArgs(c[cuenta].address, Rol.Vina)
      })
    }

    const codigosValidos = ['ABC', 'A'.repeat(20), 'GR-2023-A', '0123', '---']
    for (const codigo of codigosValidos) {
      it(`acepta el código «${codigo}»`, async () => {
        const c = await loadFixture(desplegar)
        await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { codigo })))
        expect((await c.wineChain.lote(ID)).codigo).to.equal(codigo)
      })
    }

    const codigosInvalidos = {
      vacío: '',
      'de 2 caracteres': 'AB',
      'de 21 caracteres': 'A'.repeat(21),
      larguísimo: 'A'.repeat(5_000),
      'en minúsculas': 'gr2023a',
      'con espacio': 'GR 2023',
      'con <': 'GR<23>',
      'con &': 'GR&23',
      'con comillas': 'GR"23',
      'con guion bajo': 'GR_23',
      'con Ñ': 'GRÑ23',
      'con emoji': 'GR🍷23',
      'con byte nulo': 'GR\u000023',
    }
    for (const [caso, codigo] of Object.entries(codigosInvalidos)) {
      it(`rechaza un código ${caso}`, async () => {
        const c = await loadFixture(desplegar)
        await expect(
          c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { codigo }))),
        ).to.be.revertedWithCustomError(WineChain, 'CodigoInvalido')
      })
    }

    it('rechaza un código ya usado, para que un serial no exista en dos lotes', async () => {
      const c = await loadFixture(conLote)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c))),
      ).to.be.revertedWithCustomError(WineChain, 'CodigoUsado')
    })

    const cepasValidas = {
      'de 1 byte': 'a',
      'de 40 bytes': 'x'.repeat(40),
      'de 40 bytes con tildes (20 letras de 2 bytes)': 'é'.repeat(20),
      'con caracteres de HTML, que se guardan tal cual': 'Syrah <b>&"\'',
    }
    for (const [caso, cepa] of Object.entries(cepasValidas)) {
      it(`acepta una cepa ${caso}`, async () => {
        const c = await loadFixture(desplegar)
        await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { cepa })))
        expect((await c.wineChain.lote(ID)).cepa).to.equal(cepa)
      })
    }

    const cepasInvalidas = {
      vacía: '',
      'de 41 bytes': 'x'.repeat(41),
      'de 41 bytes con tildes': `${'é'.repeat(20)}a`,
      larguísima: 'x'.repeat(5_000),
    }
    for (const [caso, cepa] of Object.entries(cepasInvalidas)) {
      it(`rechaza una cepa ${caso}`, async () => {
        const c = await loadFixture(desplegar)
        await expect(
          c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { cepa }))),
        ).to.be.revertedWithCustomError(WineChain, 'CepaInvalida')
      })
    }

    for (const botellas of [1, 50_000]) {
      it(`acepta ${botellas} botellas`, async () => {
        const c = await loadFixture(desplegar)
        await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { botellas })))
        expect((await c.wineChain.lote(ID)).botellas).to.equal(BigInt(botellas))
      })
    }

    for (const botellas of [0, 50_001]) {
      it(`rechaza ${botellas} botellas`, async () => {
        const c = await loadFixture(desplegar)
        await expect(
          c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { botellas }))),
        ).to.be.revertedWithCustomError(WineChain, 'BotellasInvalidas')
      })
    }

    it('acepta una fecha de embotellado igual al momento del bloque', async () => {
      const c = await loadFixture(desplegar)
      const ahora = (await time.latest()) + 10
      await time.setNextBlockTimestamp(ahora)
      await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { embotellado: ahora })))
      expect((await c.wineChain.lote(ID)).embotellado).to.equal(BigInt(ahora))
    })

    it('rechaza una fecha de embotellado un segundo en el futuro', async () => {
      const c = await loadFixture(desplegar)
      const ahora = (await time.latest()) + 10
      await time.setNextBlockTimestamp(ahora)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { embotellado: ahora + 1 }))),
      ).to.be.revertedWithCustomError(WineChain, 'FechaInvalida')
    })

    it('rechaza una fecha de embotellado en cero', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { embotellado: 0 }))),
      ).to.be.revertedWithCustomError(WineChain, 'FechaInvalida')
    })

    it('rechaza un hash de certificado vacío', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { hashCertificado: ethers.ZeroHash }))),
      ).to.be.revertedWithCustomError(WineChain, 'HashVacio')
    })

    it('rechaza una raíz de botellas vacía', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { raizBotellas: ethers.ZeroHash }))),
      ).to.be.revertedWithCustomError(WineChain, 'HashVacio')
    })

    it('rechaza un precio de 0 y acepta uno de 1 wei', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { precio: 0n }))),
      ).to.be.revertedWithCustomError(WineChain, 'PrecioInvalido')
      await c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { precio: 1n })))
      expect((await c.wineChain.lote(ID)).precio).to.equal(1n)
    })

    it('rechaza un transportista sin ese rol', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { transportista: c.aduana.address }))),
      )
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.aduana.address, Rol.Transportista)
    })

    it('rechaza una aduana sin ese rol', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { aduana: c.extrano.address }))),
      )
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.extrano.address, Rol.Aduana)
    })

    it('rechaza un distribuidor sin ese rol', async () => {
      const c = await loadFixture(desplegar)
      await expect(
        c.wineChain.connect(c.vina).crearLote(...(await argumentosLote(c, { distribuidor: c.vina.address }))),
      )
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.vina.address, Rol.Distribuidor)
    })
  })

  describe('firmar', () => {
    it('con las cuatro firmas el lote sale en ruta y abre el plazo de entrega', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.transportista).firmar(ID))
        .to.emit(c.wineChain, 'Firmado')
        .withArgs(ID, c.transportista.address, Rol.Transportista)
      await expect(c.wineChain.connect(c.aduana).firmar(ID))
        .to.emit(c.wineChain, 'Firmado')
        .withArgs(ID, c.aduana.address, Rol.Aduana)
      expect((await c.wineChain.lote(ID)).estado).to.equal(BigInt(Estado.PendienteFirmas))

      const tx = c.wineChain.connect(c.distribuidor).firmar(ID, { value: PRECIO })
      await expect(tx).to.emit(c.wineChain, 'Firmado').withArgs(ID, c.distribuidor.address, Rol.Distribuidor)
      const ahora = BigInt(await time.latest())
      await expect(tx)
        .to.emit(c.wineChain, 'AcuerdoIniciado')
        .withArgs(ID, ahora + PLAZO_ENTREGA)

      const lote = await c.wineChain.lote(ID)
      expect(lote.firmas).to.equal(0x0fn)
      expect(lote.estado).to.equal(BigInt(Estado.EnRuta))
      expect(lote.plazo).to.equal(ahora + PLAZO_ENTREGA)
    })

    it('acepta las firmas en cualquier orden', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.connect(c.distribuidor).firmar(ID, { value: PRECIO })
      await c.wineChain.connect(c.aduana).firmar(ID)
      expect((await c.wineChain.lote(ID)).firmas).to.equal(0b1101n)
      await expect(c.wineChain.connect(c.transportista).firmar(ID)).to.emit(c.wineChain, 'AcuerdoIniciado')
    })

    it('el depósito del distribuidor queda guardado en el contrato', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.distribuidor).firmar(ID, { value: PRECIO })).to.changeEtherBalances(
        ethers,
        [c.distribuidor, c.wineChain],
        [-PRECIO, PRECIO],
      )
    })

    it('rechaza que alguien firme dos veces', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.connect(c.transportista).firmar(ID)
      await expect(c.wineChain.connect(c.transportista).firmar(ID)).to.be.revertedWithCustomError(WineChain, 'YaFirmaste')
    })

    it('rechaza que la viña firme de nuevo: ya firmó al crear el lote', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.vina).firmar(ID)).to.be.revertedWithCustomError(WineChain, 'YaFirmaste')
    })

    for (const cuenta of ['extrano', 'oraculo', 'consorcio']) {
      it(`rechaza la firma de ${cuenta}, que no está en la cadena del lote`, async () => {
        const c = await loadFixture(conLote)
        await expect(c.wineChain.connect(c[cuenta]).firmar(ID)).to.be.revertedWithCustomError(WineChain, 'NoTeCorresponde')
      })
    }

    const montosInvalidos = { 'cero': 0n, 'un wei menos': PRECIO - 1n, 'un wei más': PRECIO + 1n }
    for (const [caso, value] of Object.entries(montosInvalidos)) {
      it(`rechaza un depósito del distribuidor de ${caso} del precio`, async () => {
        const c = await loadFixture(conLote)
        await expect(c.wineChain.connect(c.distribuidor).firmar(ID, { value }))
          .to.be.revertedWithCustomError(WineChain, 'MontoIncorrecto')
          .withArgs(PRECIO)
      })
    }

    it('rechaza la firma de un participante dado de baja', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.registrarParticipante(c.transportista, Rol.Ninguno)
      await expect(c.wineChain.connect(c.transportista).firmar(ID))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.transportista.address, Rol.Transportista)
    })

    it('rechaza la firma de un participante que ahora tiene otro rol', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.registrarParticipante(c.transportista, Rol.Aduana)
      await expect(c.wineChain.connect(c.transportista).firmar(ID))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.transportista.address, Rol.Transportista)
    })

    it('rechaza Ether de quien no es el distribuidor', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.transportista).firmar(ID, { value: 1n }))
        .to.be.revertedWithCustomError(WineChain, 'MontoIncorrecto')
        .withArgs(0n)
    })

    it('acepta una firma justo en el último segundo del plazo', async () => {
      const c = await loadFixture(conLote)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo)
      await expect(c.wineChain.connect(c.transportista).firmar(ID)).to.emit(c.wineChain, 'Firmado')
    })

    it('rechaza una firma un segundo después del plazo', async () => {
      const c = await loadFixture(conLote)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo + 1n)
      await expect(c.wineChain.connect(c.transportista).firmar(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVencido')
    })

    it('rechaza firmar un lote que ya salió', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.transportista).firmar(ID))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.EnRuta)
    })

    for (const id of [0n, 2n]) {
      it(`rechaza firmar el lote ${id}, que no existe`, async () => {
        const c = await loadFixture(conLote)
        await expect(c.wineChain.connect(c.transportista).firmar(id)).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
      })
    }
  })

  describe('traspaso de custodia', () => {
    it('quien tiene la custodia la ofrece al siguiente, sin mover todavía el NFT', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID))
        .to.emit(c.wineChain, 'CustodiaOfrecida')
        .withArgs(ID, c.vina.address, c.transportista.address)
      const lote = await c.wineChain.lote(ID)
      expect(lote.enTraspaso).to.equal(true)
      expect(lote.tramo).to.equal(0n)
      expect(await c.wineChain.ownerOf(ID)).to.equal(c.vina.address)
    })

    it('el NFT avanza con dos firmas por tramo y la entrega le paga a la viña', async () => {
      const c = await loadFixture(enRuta)
      const tramos = [
        [c.vina, c.transportista],
        [c.transportista, c.aduana],
      ]
      for (const [desde, hacia] of tramos) {
        await c.wineChain.connect(desde).entregarCustodia(ID)
        await expect(c.wineChain.connect(hacia).recibirCustodia(ID))
          .to.emit(c.wineChain, 'CustodiaRecibida')
          .withArgs(ID, desde.address, hacia.address)
        expect(await c.wineChain.ownerOf(ID)).to.equal(hacia.address)
        const lote = await c.wineChain.lote(ID)
        expect(lote.estado).to.equal(BigInt(Estado.EnRuta))
        expect(lote.enTraspaso).to.equal(false)
      }

      await c.wineChain.connect(c.aduana).entregarCustodia(ID)
      const tx = c.wineChain.connect(c.distribuidor).recibirCustodia(ID)
      await expect(tx).to.emit(c.wineChain, 'CustodiaRecibida').withArgs(ID, c.aduana.address, c.distribuidor.address)
      await expect(tx).to.emit(c.wineChain, 'LoteEntregado').withArgs(ID, c.distribuidor.address)
      await expect(tx).not.to.emit(c.wineChain, 'PagoPendiente')
      await expect(tx).to.changeEtherBalances(ethers, [c.wineChain, c.vina], [-PRECIO, PRECIO])

      const lote = await c.wineChain.lote(ID)
      expect(lote.estado).to.equal(BigInt(Estado.Entregado))
      expect(lote.tramo).to.equal(3n)
      expect(await c.wineChain.ownerOf(ID)).to.equal(c.distribuidor.address)
    })

    it('rechaza recibir un lote que el custodio no ha ofrecido', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.transportista).recibirCustodia(ID)).to.be.revertedWithCustomError(
        WineChain,
        'TraspasoNoOfrecido',
      )
    })

    for (const cuenta of ['transportista', 'aduana', 'distribuidor', 'extrano']) {
      it(`rechaza que ${cuenta} ofrezca un lote cuya custodia no tiene`, async () => {
        const c = await loadFixture(enRuta)
        await expect(c.wineChain.connect(c[cuenta]).entregarCustodia(ID)).to.be.revertedWithCustomError(WineChain, 'NoTeCorresponde')
      })
    }

    it('rechaza ofrecer dos veces el mismo traspaso', async () => {
      const c = await loadFixture(ofrecido)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID)).to.be.revertedWithCustomError(WineChain, 'TraspasoYaOfrecido')
    })

    for (const cuenta of ['aduana', 'distribuidor', 'vina', 'extrano']) {
      it(`rechaza que ${cuenta} reciba un traspaso que no le corresponde`, async () => {
        const c = await loadFixture(ofrecido)
        await expect(c.wineChain.connect(c[cuenta]).recibirCustodia(ID)).to.be.revertedWithCustomError(
          WineChain,
          'NoTeCorresponde',
        )
      })
    }

    it('rechaza ofrecer y recibir un lote que espera firmas', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.PendienteFirmas)
      await expect(c.wineChain.connect(c.transportista).recibirCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.PendienteFirmas)
    })

    it('rechaza ofrecer y recibir un lote ya entregado', async () => {
      const c = await loadFixture(entregado)
      await expect(c.wineChain.connect(c.distribuidor).entregarCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.Entregado)
      await expect(c.wineChain.connect(c.distribuidor).recibirCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.Entregado)
    })

    it('acepta ofrecer justo en el último segundo del plazo de entrega', async () => {
      const c = await loadFixture(enRuta)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID)).to.emit(c.wineChain, 'CustodiaOfrecida')
    })

    it('rechaza ofrecer un segundo después del plazo de entrega', async () => {
      const c = await loadFixture(enRuta)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo + 1n)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVencido')
    })

    it('acepta recibir justo en el último segundo del plazo de entrega', async () => {
      const c = await loadFixture(ofrecido)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo)
      await expect(c.wineChain.connect(c.transportista).recibirCustodia(ID)).to.emit(c.wineChain, 'CustodiaRecibida')
    })

    it('rechaza recibir un segundo después del plazo de entrega', async () => {
      const c = await loadFixture(ofrecido)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo + 1n)
      await expect(c.wineChain.connect(c.transportista).recibirCustodia(ID)).to.be.revertedWithCustomError(
        WineChain,
        'PlazoVencido',
      )
    })

    it('rechaza que ofrezca un custodio dado de baja', async () => {
      const c = await loadFixture(enRuta)
      await c.wineChain.registrarParticipante(c.vina, Rol.Ninguno)
      await expect(c.wineChain.connect(c.vina).entregarCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.vina.address, Rol.Vina)
    })

    it('rechaza que reciba un participante dado de baja', async () => {
      const c = await loadFixture(ofrecido)
      await c.wineChain.registrarParticipante(c.transportista, Rol.Ninguno)
      await expect(c.wineChain.connect(c.transportista).recibirCustodia(ID))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.transportista.address, Rol.Transportista)
    })
  })

  describe('registrarTemperatura', () => {
    for (const decimas of [120, 140, 160]) {
      it(`registra ${decimas / 10} °C sin cambiar el estado, porque está en rango`, async () => {
        const c = await loadFixture(enRuta)
        const tx = c.wineChain.connect(c.oraculo).registrarTemperatura(ID, decimas)
        await expect(tx).to.emit(c.wineChain, 'Lectura').withArgs(ID, decimas, c.vina.address)
        await expect(tx).not.to.emit(c.wineChain, 'FallaTermica')
        const lote = await c.wineChain.lote(ID)
        expect(lote.estado).to.equal(BigInt(Estado.EnRuta))
        expect(lote.ultimaTemperatura).to.equal(BigInt(decimas))
        expect(lote.lecturas).to.equal(1n)
      })
    }

    for (const decimas of [119, 161, -50, -32_768, 32_767]) {
      it(`con ${decimas / 10} °C el lote queda comprometido y se reembolsa al distribuidor`, async () => {
        const c = await loadFixture(enRuta)
        const tx = c.wineChain.connect(c.oraculo).registrarTemperatura(ID, decimas)
        await expect(tx).to.emit(c.wineChain, 'Lectura').withArgs(ID, decimas, c.vina.address)
        await expect(tx).to.emit(c.wineChain, 'FallaTermica').withArgs(ID, decimas, c.vina.address)
        await expect(tx).to.changeEtherBalances(ethers, [c.wineChain, c.distribuidor], [-PRECIO, PRECIO])
        const lote = await c.wineChain.lote(ID)
        expect(lote.estado).to.equal(BigInt(Estado.Comprometido))
        expect(lote.responsableFalla).to.equal(c.vina.address)
        expect(lote.ultimaTemperatura).to.equal(BigInt(decimas))
      })
    }

    const traspasosHasta = {
      transportista: [['vina', 'transportista']],
      aduana: [
        ['vina', 'transportista'],
        ['transportista', 'aduana'],
      ],
    }
    for (const [responsable, traspasos] of Object.entries(traspasosHasta)) {
      it(`si la falla ocurre con la ${responsable} como custodio, ella queda como responsable`, async () => {
        const c = await loadFixture(enRuta)
        for (const [desde, hacia] of traspasos) await traspasar(c, c[desde], c[hacia])
        await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 200))
          .to.emit(c.wineChain, 'FallaTermica')
          .withArgs(ID, 200, c[responsable].address)
        expect((await c.wineChain.lote(ID)).responsableFalla).to.equal(c[responsable].address)
      })
    }

    it('durante un traspaso ofrecido, el responsable sigue siendo quien tiene el NFT', async () => {
      const c = await loadFixture(ofrecido)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 200))
        .to.emit(c.wineChain, 'FallaTermica')
        .withArgs(ID, 200, c.vina.address)
    })

    it('cuenta cada lectura', async () => {
      const c = await loadFixture(enRuta)
      await c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 130)
      await c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 150)
      const lote = await c.wineChain.lote(ID)
      expect(lote.lecturas).to.equal(2n)
      expect(lote.ultimaTemperatura).to.equal(150n)
    })

    for (const cuenta of ['vina', 'transportista', 'extrano', 'consorcio']) {
      it(`rechaza la lectura de ${cuenta}, que no es oráculo`, async () => {
        const c = await loadFixture(enRuta)
        await expect(c.wineChain.connect(c[cuenta]).registrarTemperatura(ID, 140))
          .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
          .withArgs(c[cuenta].address, Rol.Oraculo)
      })
    }

    it('rechaza lecturas de un lote que espera firmas', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 140))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.PendienteFirmas)
    })

    it('rechaza lecturas de un lote ya comprometido', async () => {
      const c = await loadFixture(enRuta)
      await c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 200)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 140))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.Comprometido)
    })

    it('rechaza lecturas después del plazo de entrega', async () => {
      const c = await loadFixture(enRuta)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo + 1n)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 140)).to.be.revertedWithCustomError(
        WineChain,
        'PlazoVencido',
      )
    })

    it('rechaza lecturas de un lote que no existe', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(2n, 140)).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
    })
  })

  describe('reclamarTimeout', () => {
    it('rechaza cancelar mientras el plazo de firmas sigue vigente, incluso en su último segundo', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.extrano).reclamarTimeout(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVigente')
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo)
      await expect(c.wineChain.connect(c.extrano).reclamarTimeout(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVigente')
    })

    it('cancela un lote sin firmas completas y sin depósito, sin mover Ether', async () => {
      const c = await loadFixture(conLote)
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo + 1n)
      const tx = c.wineChain.connect(c.extrano).reclamarTimeout(ID)
      await expect(tx).to.emit(c.wineChain, 'LoteCancelado').withArgs(ID)
      await expect(tx).to.changeEtherBalances(ethers, [c.wineChain, c.distribuidor, c.extrano], [0n, 0n, 0n])
      expect((await c.wineChain.lote(ID)).estado).to.equal(BigInt(Estado.Cancelado))
    })

    it('al cancelar, devuelve el depósito al distribuidor y nada a quien llama', async () => {
      const c = await loadFixture(conLote)
      await c.wineChain.connect(c.distribuidor).firmar(ID, { value: PRECIO })
      await time.increaseTo((await c.wineChain.lote(ID)).plazo + 1n)
      const tx = c.wineChain.connect(c.extrano).reclamarTimeout(ID)
      await expect(tx).to.emit(c.wineChain, 'LoteCancelado')
      await expect(tx).to.changeEtherBalances(
        ethers,
        [c.wineChain, c.distribuidor, c.extrano],
        [-PRECIO, PRECIO, 0n],
      )
    })

    it('rechaza reclamar mientras el plazo de entrega sigue vigente, incluso en su último segundo', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.extrano).reclamarTimeout(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVigente')
      await time.setNextBlockTimestamp((await c.wineChain.lote(ID)).plazo)
      await expect(c.wineChain.connect(c.extrano).reclamarTimeout(ID)).to.be.revertedWithCustomError(WineChain, 'PlazoVigente')
    })

    it('con la entrega vencida y sin traspaso ofrecido, culpa al custodio y reembolsa al distribuidor', async () => {
      const c = await loadFixture(enRuta)
      await traspasar(c, c.vina, c.transportista)
      await time.increaseTo((await c.wineChain.lote(ID)).plazo + 1n)
      const tx = c.wineChain.connect(c.extrano).reclamarTimeout(ID)
      await expect(tx).to.emit(c.wineChain, 'EntregaVencida').withArgs(ID, c.transportista.address)
      await expect(tx).to.changeEtherBalances(
        ethers,
        [c.wineChain, c.distribuidor, c.extrano],
        [-PRECIO, PRECIO, 0n],
      )
      const lote = await c.wineChain.lote(ID)
      expect(lote.estado).to.equal(BigInt(Estado.Comprometido))
      expect(lote.responsableFalla).to.equal(c.transportista.address)
    })

    it('si la aduana no recibe el traspaso ofrecido, ella queda como responsable', async () => {
      const c = await loadFixture(enRuta)
      await traspasar(c, c.vina, c.transportista)
      await c.wineChain.connect(c.transportista).entregarCustodia(ID)
      await time.increaseTo((await c.wineChain.lote(ID)).plazo + 1n)
      const tx = c.wineChain.connect(c.extrano).reclamarTimeout(ID)
      await expect(tx).to.emit(c.wineChain, 'EntregaVencida').withArgs(ID, c.aduana.address)
      await expect(tx).to.changeEtherBalances(
        ethers,
        [c.wineChain, c.distribuidor, c.extrano],
        [-PRECIO, PRECIO, 0n],
      )
      expect((await c.wineChain.lote(ID)).responsableFalla).to.equal(c.aduana.address)
    })

    it('si el distribuidor no recibe el lote que le ofrecieron, queda como responsable y la viña cobra', async () => {
      const c = await loadFixture(enRuta)
      await traspasar(c, c.vina, c.transportista)
      await traspasar(c, c.transportista, c.aduana)
      await c.wineChain.connect(c.aduana).entregarCustodia(ID)
      await time.increaseTo((await c.wineChain.lote(ID)).plazo + 1n)
      const tx = c.wineChain.connect(c.distribuidor).reclamarTimeout(ID)
      await expect(tx).to.emit(c.wineChain, 'EntregaVencida').withArgs(ID, c.distribuidor.address)
      await expect(tx).to.changeEtherBalances(
        ethers,
        [c.wineChain, c.vina, c.distribuidor],
        [-PRECIO, PRECIO, 0n],
      )
      const lote = await c.wineChain.lote(ID)
      expect(lote.estado).to.equal(BigInt(Estado.Comprometido))
      expect(lote.responsableFalla).to.equal(c.distribuidor.address)
    })

    const terminados = {
      entregado: [entregado, Estado.Entregado],
      comprometido: [
        async function comprometido() {
          const c = await enRuta()
          await c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 200)
          return c
        },
        Estado.Comprometido,
      ],
      cancelado: [
        async function cancelado() {
          const c = await conLote()
          await time.increaseTo((await c.wineChain.lote(ID)).plazo + 1n)
          await c.wineChain.reclamarTimeout(ID)
          return c
        },
        Estado.Cancelado,
      ],
    }
    for (const [caso, [fixture, estado]] of Object.entries(terminados)) {
      it(`rechaza reclamar un lote ${caso}`, async () => {
        const c = await loadFixture(fixture)
        await time.increase(DIA * 2)
        await expect(c.wineChain.reclamarTimeout(ID))
          .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
          .withArgs(estado)
      })
    }

    it('rechaza reclamar un lote que no existe', async () => {
      const c = await loadFixture(desplegar)
      await expect(c.wineChain.reclamarTimeout(ID)).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
    })
  })

  describe('marcarVendida y verificarBotella', () => {
    it('vende una botella auténtica y la marca como vendida', async () => {
      const c = await loadFixture(entregado)
      expect([...(await c.wineChain.verificarBotella(ID, SERIAL, PRUEBA))]).to.deep.equal([true, false])
      await expect(c.wineChain.connect(c.distribuidor).marcarVendida(ID, SERIAL, PRUEBA))
        .to.emit(c.wineChain, 'BotellaVendida')
        .withArgs(ID, ARBOL.leafHash([SERIAL]), SERIAL)
      expect([...(await c.wineChain.verificarBotella(ID, SERIAL, PRUEBA))]).to.deep.equal([true, true])
    })

    it('vende cada botella del lote una vez, sin afectar a las demás', async () => {
      const c = await loadFixture(entregado)
      const [primera, ...resto] = seriales('GR2023A', 4)
      await c.wineChain.connect(c.distribuidor).marcarVendida(ID, primera, ARBOL.getProof([primera]))
      for (const serial of resto) {
        const prueba = ARBOL.getProof([serial])
        expect([...(await c.wineChain.verificarBotella(ID, serial, prueba))]).to.deep.equal([true, false])
        await c.wineChain.connect(c.distribuidor).marcarVendida(ID, serial, prueba)
      }
    })

    it('detecta un serial clonado: la segunda venta revierte', async () => {
      const c = await loadFixture(entregado)
      await c.wineChain.connect(c.distribuidor).marcarVendida(ID, SERIAL, PRUEBA)
      await expect(c.wineChain.connect(c.distribuidor).marcarVendida(ID, SERIAL, PRUEBA)).to.be.revertedWithCustomError(
        WineChain,
        'BotellaYaVendida',
      )
    })

    const pruebasFalsas = {
      'la prueba de otro serial': [SERIAL, ARBOL.getProof(['GR2023A-00002'])],
      'un serial que no está en el lote': ['GR2023A-00005', PRUEBA],
      'un serial de otro lote con su prueba': ['CS2024B-00001', OTRO_ARBOL.getProof(['CS2024B-00001'])],
      'una prueba vacía': [SERIAL, []],
      'un serial vacío': ['', PRUEBA],
      'un serial con HTML': ['<script>alert(1)</script>', PRUEBA],
      'un serial con Unicode': ['GR2023A-0000１', PRUEBA],
      'un serial larguísimo': ['A'.repeat(10_000), PRUEBA],
      'un nodo interno del árbol usado como hoja': [ARBOL.root, []],
    }
    for (const [caso, [serial, prueba]] of Object.entries(pruebasFalsas)) {
      it(`rechaza ${caso}`, async () => {
        const c = await loadFixture(entregado)
        expect([...(await c.wineChain.verificarBotella(ID, serial, prueba))]).to.deep.equal([false, false])
        await expect(c.wineChain.connect(c.distribuidor).marcarVendida(ID, serial, prueba)).to.be.revertedWithCustomError(
          WineChain,
          'BotellaAjena',
        )
      })
    }

    it('rechaza que venda un distribuidor dado de baja', async () => {
      const c = await loadFixture(entregado)
      await c.wineChain.registrarParticipante(c.distribuidor, Rol.Ninguno)
      await expect(c.wineChain.connect(c.distribuidor).marcarVendida(ID, SERIAL, PRUEBA))
        .to.be.revertedWithCustomError(WineChain, 'RolIncorrecto')
        .withArgs(c.distribuidor.address, Rol.Distribuidor)
    })

    it('rechaza vender antes de la entrega', async () => {
      const c = await loadFixture(enRuta)
      await expect(c.wineChain.connect(c.distribuidor).marcarVendida(ID, SERIAL, PRUEBA))
        .to.be.revertedWithCustomError(WineChain, 'EstadoIncorrecto')
        .withArgs(Estado.EnRuta)
    })

    for (const cuenta of ['vina', 'aduana', 'extrano']) {
      it(`rechaza que ${cuenta} venda, porque no es el distribuidor del lote`, async () => {
        const c = await loadFixture(entregado)
        await expect(c.wineChain.connect(c[cuenta]).marcarVendida(ID, SERIAL, PRUEBA)).to.be.revertedWithCustomError(
          WineChain,
          'NoTeCorresponde',
        )
      })
    }

    it('rechaza verificar una botella de un lote que no existe', async () => {
      const c = await loadFixture(entregado)
      await expect(c.wineChain.verificarBotella(2n, SERIAL, PRUEBA)).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
    })
  })

  describe('consultas', () => {
    for (const id of [0n, 2n]) {
      it(`lote(${id}) revierte porque el lote no existe`, async () => {
        const c = await loadFixture(conLote)
        await expect(c.wineChain.lote(id)).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
      })
    }
  })

  describe('NFT del lote', () => {
    it('transferFrom revierte: el lote solo cambia de manos por custodia', async () => {
      const c = await loadFixture(conLote)
      await expect(
        c.wineChain.connect(c.vina).transferFrom(c.vina, c.extrano, ID),
      ).to.be.revertedWithCustomError(WineChain, 'NoTransferible')
    })

    it('safeTransferFrom revierte, con y sin datos', async () => {
      const c = await loadFixture(conLote)
      const sinDatos = c.wineChain.connect(c.vina)['safeTransferFrom(address,address,uint256)']
      const conDatos = c.wineChain.connect(c.vina)['safeTransferFrom(address,address,uint256,bytes)']
      await expect(sinDatos(c.vina, c.extrano, ID)).to.be.revertedWithCustomError(WineChain, 'NoTransferible')
      await expect(conDatos(c.vina, c.extrano, ID, '0x')).to.be.revertedWithCustomError(
        WineChain,
        'NoTransferible',
      )
    })

    it('approve revierte: nadie puede autorizar a otro a mover el lote', async () => {
      const c = await loadFixture(conLote)
      await expect(c.wineChain.connect(c.vina).approve(c.extrano, ID)).to.be.revertedWithCustomError(
        WineChain,
        'NoTransferible',
      )
      expect(await c.wineChain.getApproved(ID)).to.equal(ethers.ZeroAddress)
    })

    for (const aprobado of [true, false]) {
      it(`setApprovalForAll(${aprobado}) revierte: nadie opera los lotes de otro`, async () => {
        const c = await loadFixture(conLote)
        await expect(c.wineChain.connect(c.vina).setApprovalForAll(c.extrano, aprobado)).to.be.revertedWithCustomError(
          WineChain,
          'NoTransferible',
        )
        expect(await c.wineChain.isApprovedForAll(c.vina, c.extrano)).to.equal(false)
      })
    }
  })

  describe('pagos a contratos que se portan mal', () => {
    it('a una viña que acepta Ether se le paga directo, sin saldo pendiente', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Acepta)
      await hastaElUltimoTraspaso(c)
      const entrega = c.wineChain.connect(c.distribuidor).recibirCustodia(ID)
      await expect(entrega).not.to.emit(c.wineChain, 'PagoPendiente')
      await expect(entrega).to.changeEtherBalances(ethers, [c.wineChain, c.receptor], [-PRECIO, PRECIO])
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(0n)
    })

    it('si la viña rechaza el pago, el lote igual se entrega y el monto queda pendiente', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Rechaza)
      await hastaElUltimoTraspaso(c)
      await expect(c.wineChain.connect(c.distribuidor).recibirCustodia(ID))
        .to.emit(c.wineChain, 'PagoPendiente')
        .withArgs(c.receptor.target, PRECIO)
      expect((await c.wineChain.lote(ID)).estado).to.equal(BigInt(Estado.Entregado))
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(PRECIO)
    })

    it('si la viña consume todo el gas, el lote igual se entrega y el monto queda pendiente', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.ConsumeGas)
      await entregar(c)
      expect((await c.wineChain.lote(ID)).estado).to.equal(BigInt(Estado.Entregado))
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(PRECIO)
    })

    it('el saldo pendiente se retira después y queda en cero', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Rechaza)
      await entregar(c)
      await c.receptor.setModo(Modo.Acepta)
      const tx = llamar(c, 'retirar')
      await expect(tx).to.emit(c.wineChain, 'Retiro').withArgs(c.receptor.target, PRECIO)
      await expect(tx).to.changeEtherBalances(ethers, [c.wineChain, c.receptor], [-PRECIO, PRECIO])
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(0n)
    })

    it('si el retiro falla, revierte y el saldo sigue pendiente', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Rechaza)
      await entregar(c)
      await expect(llamar(c, 'retirar')).to.be.revertedWithCustomError(WineChain, 'TransferenciaFallida')
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(PRECIO)
    })

    it('rechaza retirar sin saldo pendiente', async () => {
      const c = await loadFixture(desplegar)
      await expect(c.wineChain.connect(c.extrano).retirar()).to.be.revertedWithCustomError(WineChain, 'SinSaldo')
    })

    it('bloquea la reentrada durante el pago de la entrega', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Reentra)
      await entregar(c)
      expect(await c.receptor.intentosReentrada()).to.equal(1n)
      expect(await c.receptor.reentradaExitosa()).to.equal(false)
      expect(await ethers.provider.getBalance(c.wineChain)).to.equal(0n)
    })

    it('bloquea la reentrada durante un retiro y paga una sola vez', async () => {
      const c = await loadFixture(receptorComoVina)
      await c.receptor.setModo(Modo.Rechaza)
      await entregar(c)
      await c.receptor.setModo(Modo.Reentra)
      await expect(llamar(c, 'retirar')).to.changeEtherBalances(ethers, [c.wineChain, c.receptor], [-PRECIO, PRECIO])
      expect(await c.receptor.intentosReentrada()).to.equal(1n)
      expect(await c.receptor.reentradaExitosa()).to.equal(false)
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(0n)
    })

    it('si el distribuidor rechaza el reembolso por falla térmica, queda pendiente', async () => {
      const c = await loadFixture(receptorComoDistribuidor)
      await c.receptor.setModo(Modo.Rechaza)
      await expect(c.wineChain.connect(c.oraculo).registrarTemperatura(ID, 200))
        .to.emit(c.wineChain, 'PagoPendiente')
        .withArgs(c.receptor.target, PRECIO)
      expect(await c.wineChain.pendientes(c.receptor)).to.equal(PRECIO)
    })

    it('el contrato que actúa como participante recibe los mismos errores', async () => {
      const c = await loadFixture(receptorComoVina)
      await expect(llamar(c, 'firmar', [2n])).to.be.revertedWithCustomError(WineChain, 'LoteInexistente')
    })
  })
})
