import { Contract, Interface } from 'ethers'

/**
 * Las funciones, eventos y errores de contracts/WineChain.sol que usa la DApp.
 * tests/contracts/dapp.test.js comprueba que cada uno exista igual en el contrato
 * compilado y recorre el acuerdo completo con este ABI: si el contrato cambia, la
 * prueba falla antes de que falle la DApp.
 */
export const ABI = Object.freeze([
  'function registrarParticipante(address cuenta, uint8 rol)',
  'function crearLote(string codigo, string cepa, uint32 botellas, uint64 embotellado, bytes32 hashCertificado, bytes32 raizBotellas, address transportista, address aduana, address distribuidor, uint256 precio) returns (uint256 id)',
  'function firmar(uint256 id) payable',
  'function entregarCustodia(uint256 id)',
  'function recibirCustodia(uint256 id)',
  'function registrarTemperatura(uint256 id, int16 decimas)',
  'function reclamarTimeout(uint256 id)',
  'function marcarVendida(uint256 id, string serial, bytes32[] prueba)',
  'function retirar()',
  'function lote(uint256 id) view returns (tuple(string codigo, string cepa, uint32 botellas, uint64 embotellado, bytes32 hashCertificado, bytes32 raizBotellas, address[4] cadena, uint8 firmas, uint8 tramo, uint8 estado, uint256 precio, address responsableFalla, int16 ultimaTemperatura, uint32 lecturas, uint64 plazo, bool enTraspaso))',
  'function verificarBotella(uint256 id, string serial, bytes32[] prueba) view returns (bool autentica, bool vendida)',
  'function rolDe(address cuenta) view returns (uint8)',
  'function pendientes(address cuenta) view returns (uint256)',
  'function consorcio() view returns (address)',
  'function bloqueDespliegue() view returns (uint256)',
  'event LoteCreado(uint256 indexed loteId, address indexed vina, string codigo, uint32 botellas, uint256 precio)',
  'event Firmado(uint256 indexed loteId, address indexed participante, uint8 rol)',
  'event AcuerdoIniciado(uint256 indexed loteId, uint64 plazoEntrega)',
  'event CustodiaOfrecida(uint256 indexed loteId, address indexed desde, address indexed hacia)',
  'event CustodiaRecibida(uint256 indexed loteId, address indexed desde, address indexed hacia)',
  'event Lectura(uint256 indexed loteId, int16 decimas, address indexed custodio)',
  'event FallaTermica(uint256 indexed loteId, int16 decimas, address indexed responsable)',
  'event EntregaVencida(uint256 indexed loteId, address indexed responsable)',
  'event LoteEntregado(uint256 indexed loteId, address indexed distribuidor)',
  'event LoteCancelado(uint256 indexed loteId)',
  'event BotellaVendida(uint256 indexed loteId, bytes32 indexed hoja, string serial)',
  'error SoloConsorcio()',
  'error DireccionVacia()',
  'error RolIncorrecto(address cuenta, uint8 esperado)',
  'error CodigoInvalido()',
  'error CodigoUsado()',
  'error CepaInvalida()',
  'error BotellasInvalidas()',
  'error FechaInvalida()',
  'error HashVacio()',
  'error PrecioInvalido()',
  'error LoteInexistente()',
  'error EstadoIncorrecto(uint8 actual)',
  'error PlazoVencido()',
  'error PlazoVigente()',
  'error NoTeCorresponde()',
  'error YaFirmaste()',
  'error MontoIncorrecto(uint256 esperado)',
  'error TraspasoYaOfrecido()',
  'error TraspasoNoOfrecido()',
  'error BotellaAjena()',
  'error BotellaYaVendida()',
  'error SinSaldo()',
  'error TransferenciaFallida()',
])

export const INTERFAZ = new Interface(ABI)

/** El contrato en `direccion`: con un proveedor solo lee; con un firmante también escribe. */
export const conectarContrato = (direccion, runner) => new Contract(direccion, ABI, runner)
