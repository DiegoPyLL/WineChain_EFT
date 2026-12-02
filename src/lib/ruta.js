/** La ruta de una dirección del navegador: sin `.html` ni barra final. */
export const rutaDe = (direccion) => direccion.replace(/\.html$|\/$/, '') || '/'
