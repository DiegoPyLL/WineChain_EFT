import { describe, expect, it } from 'vitest';
import { parseEther } from 'ethers';
import {
    direccionCorta,
    enlaceExplorador,
    ethAWei,
    formatearCantidad,
    formatearEthDesdeWei,
    formatearFecha,
    formatearMonedaClp,
    formatearTemperaturaCentesimas,
    nombreEstado,
    nombreRol,
    traducirErrorContrato,
} from '../../src/dapp/vista.js';

describe('src/dapp/vista.js', () => {
    it('formatea direcciones, enlaces de explorador, cantidades, temperaturas, ETH, fechas y CLP', () => {
        const dir = '0x1234567890abcdef1234567890abcdef12345678';
        expect(direccionCorta(dir)).toBe('0x1234…5678');
        expect(direccionCorta('')).toBe('—');
        expect(direccionCorta('0x1234')).toBe('0x1234');

        expect(enlaceExplorador('tx', '0xabc', 'sepolia')).toBe('https://sepolia.etherscan.io/tx/0xabc');
        expect(enlaceExplorador('address', dir, 'sepolia')).toBe(
            `https://sepolia.etherscan.io/address/${dir}`,
        );
        expect(enlaceExplorador('block', 50, 'sepolia')).toBe('https://sepolia.etherscan.io/block/50');
        expect(enlaceExplorador('tx', '0xabc', 'local')).toBe('');
        expect(enlaceExplorador('otro', '0xabc', 'sepolia')).toBe('https://sepolia.etherscan.io');

        expect(formatearCantidad(50000)).toContain('50');
        expect(formatearCantidad(null)).toBe('—');

        expect(formatearTemperaturaCentesimas(1450)).toContain('14,5');
        expect(formatearTemperaturaCentesimas(null)).toBe('—');

        const wei = parseEther('1.25');
        expect(ethAWei('1.25')).toBe(wei);
        expect(formatearEthDesdeWei(wei, 'SEP')).toBe('1.25 SEP');
        expect(formatearEthDesdeWei(null)).toBe('—');

        expect(formatearFecha('2026-12-03')).toMatch(/03[-/]12[-/]2026/);
        expect(formatearFecha(1700000000)).toBeTruthy();
        expect(formatearFecha('')).toBe('—');

        expect(formatearMonedaClp(25000)).toContain('25');
        expect(formatearMonedaClp(NaN)).toBe('—');

        expect(nombreEstado(1)).toBe('Certificado');
        expect(nombreEstado(99)).toContain('99');
        expect(nombreRol(2)).toBe('Transportista');
        expect(nombreRol(99)).toContain('99');
    });

    it('traduce errores de wallet, red y custom errors del contrato en español', () => {
        expect(traducirErrorContrato(null)).toContain('inesperado');
        expect(traducirErrorContrato({ code: 4001 })).toContain('cancelada');
        expect(traducirErrorContrato({ code: 'ACTION_REJECTED' })).toContain('cancelada');
        expect(traducirErrorContrato({ code: 'INSUFFICIENT_FUNDS' })).toContain('insuficientes');
        expect(traducirErrorContrato({ code: 'NETWORK_ERROR' })).toContain('RPC');
        expect(traducirErrorContrato({ errorName: 'LoteYaVendido' })).toContain('segunda compra');
        expect(traducirErrorContrato({ reason: 'PruebaMerkleInvalida' })).toContain('Merkle');
        expect(traducirErrorContrato({ message: 'MetaMask Tx Signature: user rejected' })).toContain(
            'cancelada',
        );
        expect(traducirErrorContrato({ message: 'Fallo genérico' })).toBe('Fallo genérico');
    });
});