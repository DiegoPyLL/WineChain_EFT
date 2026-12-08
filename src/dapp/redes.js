/**
 * Las redes donde puede estar el contrato: Sepolia para la entrega y Hardhat para
 * desarrollar. El RPC de Sepolia es el público de Tenderly porque guarda el
 * historial completo de eventos; otros públicos lo borran a los pocos días
 * (ADR 0009). La política de seguridad (lib/seguridad.js) lo autoriza desde aquí.
 */
export const REDES = Object.freeze({
  sepolia: Object.freeze({
    clave: 'sepolia',
    nombre: 'Ethereum Sepolia',
    chainId: 11155111,
    rpcUrl: 'https://gateway.tenderly.co/public/sepolia',
    exploradorUrl: 'https://sepolia.etherscan.io',
    moneda: Object.freeze({ name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 }),
  }),
  local: Object.freeze({
    clave: 'local',
    nombre: 'Hardhat local',
    chainId: 31337,
    rpcUrl: 'http://127.0.0.1:8545',
    exploradorUrl: '',
    moneda: Object.freeze({ name: 'Ether', symbol: 'ETH', decimals: 18 }),
  }),
})

/** La red cuyo `chainId` es ese (número o hexadecimal), o `null` si la DApp no la conoce. */
export function redPorChainId(chainId) {
  const numero = Number(chainId)
  return Object.values(REDES).find((red) => red.chainId === numero) ?? null
}
