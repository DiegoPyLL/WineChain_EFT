# Riesgos y oportunidades del modelo de tokens

> Actualizado: 09-12-2026

El análisis que pide el indicador IE8 de la rúbrica: los riesgos y las oportunidades del modelo de tokens de WineChain, su impacto en la economía digital y la propiedad intelectual, y por qué es sostenible. Sirve para el informe (1.4.C y 1.5), el pitch y las preguntas de la defensa ([banco EA3](eft/banco-preguntas-ea3.md)).

## El modelo, en una línea por pieza

| Pieza | Qué es | Por qué así |
| --- | --- | --- |
| **El lote** | Un NFT ERC-721 que no se puede transferir: solo pasa al siguiente custodio con `recibirCustodia` | Un lote es único, y su dueño en la cadena debe ser quien lo tiene físicamente |
| **Las botellas** | Una raíz de Merkle de sus seriales, guardada en el lote; cada serial se vende una vez | Un NFT por botella costaría unos 2.500 millones de gas por lote de 50.000 |
| **El pago** | ETH en garantía, depositado por el distribuidor al firmar | Se libera solo según las reglas: a la viña si llega bien, de vuelta si falla |
| **El gobierno** | La wallet del consorcio registra a los participantes | Simple para la demo; en producción, una multisig o una DAO del consorcio |

No hay un token fungible propio ni un token de gobernanza. Es una decisión: un token especulativo no resuelve ninguna de las dos fallas del caso y agrega riesgo regulatorio.

## Riesgos

| Riesgo | Qué puede pasar | Mitigación hoy | En producción |
| --- | --- | --- | --- |
| **Oráculo de confianza** | El contrato cree cualquier lectura de la wallet `Oraculo`. Un sensor manipulado o una llave robada inventan una falla, o la esconden | Solo una wallet registrada lee; el consorcio la da de baja | Lecturas firmadas por el sensor del contenedor y varias fuentes (una red de oráculos), con la mediana |
| **La cadena garantiza integridad, no verdad** | Si alguien registra un dato falso, queda falso para siempre | Cada dato tiene autor (`msg.sender`) y fecha: el que mintió queda identificado | Actas de entrega y sensores sellados, fuera de la cadena |
| **Consorcio centralizado** | La wallet del consorcio puede registrar participantes falsos o dar de baja a uno legítimo | `consorcio` es inmutable y cada registro queda en un evento | Multisig (por ejemplo, 3 de 5 empresas) o DAO del consorcio |
| **Pérdida o robo de llaves** | Quien tiene la llave actúa como el participante; quien la pierde no puede firmar | Dar de baja la wallet y registrar otra; los lotes abiertos se cierran por plazo | Wallets de hardware y multisig por empresa |
| **Volatilidad del pago** | El precio en ETH cambia entre la firma y la entrega | En la demo, ETH de prueba sin valor | Pago en una stablecoin (un token ERC-20 atado al dólar) |
| **Errores del contrato** | El código desplegado no se puede corregir | 169 pruebas al 100 % de cobertura, bibliotecas de OpenZeppelin y la DApp probada contra el contrato compilado | Análisis estático y auditoría externa antes de producción |
| **Privacidad** | Todo lo que guarda Sepolia es público: códigos, montos, direcciones | Ningún dato personal en la cadena ([ADR 0007](../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md)) | Red permisionada (Besu) visible solo para el consorcio |
| **Confusión con un NFT coleccionable** | Alguien cree que el NFT del lote es un activo que se compra o se revende | El NFT no se puede transferir ni aprobar fuera de la custodia | Explicarlo en el contrato comercial: es un recibo de custodia, no un título |
| **Botella clonada con un serial nunca vendido** | Un falsificador copia el serial de una botella que todavía no se vende, y la vende primero | La segunda venta, la de la botella original, revierte y delata el clon | Seriales impresos bajo un sello que se rompe al abrir, o etiquetas NFC con firma |

## Oportunidades

- **Pagos sin intermediario:** la garantía y su liberación automática reemplazan una carta de crédito o un notario para el caso del lote que llega bien.
- **Seguros paramétricos:** con lecturas de temperatura confiables, una aseguradora puede pagar automáticamente cuando el lote sale de rango, sin peritaje.
- **Financiamiento contra inventario:** un lote con historial verificable puede servir de garantía para un crédito de exportación, como un certificado de depósito digital.
- **Mercado secundario y vinos finos:** un comprador verifica que la botella es original y que no se ha vendido antes. El fraude con vinos finos es conocido (el caso de Rudy Kurniawan, condenado en 2013 en Estados Unidos por vender vino falsificado).
- **Etiqueta electrónica:** desde diciembre de 2023 la Unión Europea exige declarar ingredientes y nutrición de los vinos, y permite hacerlo con una etiqueta electrónica (un código QR). El mismo QR puede llevar a la verificación de la botella.
- **Reputación de la marca:** la viña puede demostrar a un importador que sus lotes llegan en rango, con datos que el importador no tiene que creerle.

## Propiedad intelectual

- **El NFT no transfiere la marca ni la denominación de origen.** Quien tiene el NFT del lote tiene la custodia, no un derecho sobre la marca de la viña.
- **Contra la falsificación de marca**, el valor está en que solo este contrato acuña lotes y solo la viña registrada los crea: un NFT «de la viña» acuñado por otro contrato no pasa la verificación.
- **El certificado de origen no se publica:** solo su hash. El documento sigue siendo de la viña y de quien lo emite; la cadena prueba que no cambió.
- **El código es MIT**, como OpenZeppelin: otra viña puede reutilizarlo. La ventaja competitiva no está en el código sino en el consorcio y sus datos.

## Por qué es sostenible

- **Ambiental:** Ethereum usa prueba de participación desde septiembre de 2022, con un consumo ≈ 99,9 % menor que con prueba de trabajo. En producción, Besu con QBFT corre en unos pocos nodos del consorcio, sin minería.
- **Económica:** un lote completo cuesta 896.279 de gas en Hardhat entre los cuatro participantes. En Sepolia, crear estado cuesta de 5 a 7 veces más: el primer `crearLote` real gastó 2.020.226 de gas, 0,003 ETH con la propina que propone MetaMask ([contrato-winechain.md](../architecture/contrato-winechain.md) § 5). Sigue siendo una fracción mínima del valor de un lote. Vender una botella cuesta casi lo mismo en un lote de 4 que en uno de 50.000 (≈ 63.000 y ≈ 73.000 de gas), gracias al árbol de Merkle. En Besu no hay comisión por transacción: el costo es operar los nodos.
- **Técnica:** el contrato es inmutable, sin dueño que cambie las reglas, y usa estándares (ERC-721) y bibliotecas auditadas. Si hay que cambiar algo, se despliega otro contrato y los lotes viejos siguen verificables.
- **Social y de adopción:** el modelo funciona si la naviera y la aduana aceptan firmar con una wallet. Ese es el riesgo de adopción más real, y el que hundió a TradeLens (Maersk e IBM), que cerró a comienzos de 2023 porque el resto de la industria no se sumó. Por eso la propuesta es un consorcio donde cada parte opera un nodo y gana algo concreto: la viña cobra antes, el distribuidor no paga por un lote dañado y la aduana recibe documentos que no puede adulterar nadie.
