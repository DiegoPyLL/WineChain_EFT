import { Contract, Interface, getAddress } from 'ethers';
import { resolverConfiguracion } from './config.js';

export const Estado = Object.freeze({
    Creado: 0,
    Certificado: 1,
    EnCustodia: 2,
    Vendido: 3,
    Rechazado: 4,
    Retirado: 5,
});

export const NOMBRES_ESTADO = Object.freeze({
    0: 'Creado',
    1: 'Certificado',
    2: 'EnCustodia',
    3: 'Vendido',
    4: 'Rechazado',
    5: 'Retirado',
});

export const Rol = Object.freeze({
    Ninguno: 0,
    Vina: 1,
    Transportista: 2,
    Aduana: 3,
    Distribuidor: 4,
    Oraculo: 5,
});

export const NOMBRES_ROL = Object.freeze({
    0: 'Ninguno',
    1: 'Vina',
    2: 'Transportista',
    3: 'Aduana',
    4: 'Distribuidor',
    5: 'Oraculo',
});

export const REDES = Object.freeze({
    sepolia: Object.freeze({
        clave: 'sepolia',
        nombre: 'Ethereum Sepolia',
        chainId: 11155111,
        chainIdHex: '0xaa36a7',
        rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
        exploradorUrl: 'https://sepolia.etherscan.io',
        moneda: Object.freeze({
            nombre: 'Sepolia ETH',
            simbolo: 'SEP',
            decimales: 18,
        }),
    }),
    local: Object.freeze({
        clave: 'local',
        nombre: 'Hardhat Local',
        chainId: 31337,
        chainIdHex: '0x7a69',
        rpcUrl: 'http://127.0.0.1:8545',
        exploradorUrl: '',
        moneda: Object.freeze({
            nombre: 'Ether',
            simbolo: 'ETH',
            decimales: 18,
        }),
    }),
});

const INDICE_CHAIN_ID = new Map(
    Object.values(REDES).map((red) => [red.chainId, red]),
);

export function redPorChainId(chainId) {
    if (chainId === null || chainId === undefined || chainId === '') {
        return null;
    }
    const numero =
        typeof chainId === 'string' && chainId.startsWith('0x')
            ? Number.parseInt(chainId, 16)
            : Number(chainId);

    if (!Number.isSafeInteger(numero)) {
        return null;
    }
    return INDICE_CHAIN_ID.get(numero) ?? null;
}

export const ABI_WINECHAIN = Object.freeze([
    'function registrarParticipante(address cuenta, uint8 rol) external',
    'function aceptarTerminos() external',
    'function crearLote(string codigo, string cepa, uint256 cantidadBotellas, string fechaEmbotellado, bytes32 hashCertificado, bytes32 raizMerkle, uint256 precioWei) external returns (uint256)',
    'function firmarLote(uint256 idLote) external',
    'function transferirCustodia(uint256 idLote, address nuevoCustodio, string serialBotella, bytes32[] pruebaMerkle) external',
    'function reportarTemperatura(uint256 idLote, int256 temperaturaCentesimas) external',
    'function comprarLote(uint256 idLote) external payable',
    'function retirarFondos() external',
    'function consultarLote(uint256 idLote) external view returns (uint256 id, string codigo, string cepa, uint256 cantidadBotellas, string fechaEmbotellado, bytes32 hashCertificado, bytes32 raizMerkle, uint256 precioWei, address custodioActual, uint8 estado, int256 ultimaTemperatura)',
    'function verificarBotella(uint256 idLote, string serialBotella, bytes32[] pruebaMerkle) external view returns (bool)',
    'event ParticipanteRegistrado(address indexed cuenta, uint8 rol)',
    'event TerminosAceptados(address indexed cuenta)',
    'event LoteCreado(uint256 indexed idLote, string codigo, address indexed creador, bytes32 raizMerkle)',
    'event LoteFirmado(uint256 indexed idLote, address indexed firmante)',
    'event CustodiaTransferida(uint256 indexed idLote, address indexed anterior, address indexed nuevo, string serialBotella)',
    'event TemperaturaReportada(uint256 indexed idLote, int256 temperaturaCentesimas, uint8 estadoResultante)',
    'event LoteVendido(uint256 indexed idLote, address indexed comprador, uint256 montoWei)',
    'event FondosRetirados(address indexed beneficiario, uint256 montoWei)',
]);

export const INTERFAZ_WINECHAIN = new Interface(ABI_WINECHAIN);

export function conectarContrato(runner, opciones = {}) {
    if (!runner) {
        throw new Error('Se requiere un Provider o Signer válido para conectar el contrato.');
    }
    const config = resolverConfiguracion(opciones.fuenteBusqueda);
    const direccionRaw = opciones.direccion ?? config.direccionContrato;
    const direccionNormalizada = getAddress(direccionRaw);

    return new Contract(direccionNormalizada, ABI_WINECHAIN, runner);
}