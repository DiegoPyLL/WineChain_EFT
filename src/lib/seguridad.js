/**
 * Las cabeceras de seguridad del sitio, en un solo sitio. El prerender las escribe
 * en `dist/_headers`, que Cloudflare aplica a todo lo que sirve.
 *
 * La política es estricta porque la página no tiene scripts en línea ni dominios
 * ajenos. Si una página añade un recurso externo, la política se amplía aquí y
 * no en la página.
 *
 * - `style-src 'unsafe-inline'`: el CSS va incrustado en el HTML para no bloquear
 *   el primer pintado.
 * - `img-src data:`: los SVG pequeños pueden ir en línea.
 * - `connect-src`: habilita el RPC público de Ethereum Sepolia para el modo
 *   espectador y consultas de lectura sin wallet.
 */
const RPC_SEPOLIA_PUBLICO = 'https://ethereum-sepolia-rpc.publicnode.com'

const POLITICA = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' ${RPC_SEPOLIA_PUBLICO}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const CABECERAS = {
  'Content-Security-Policy': POLITICA,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}