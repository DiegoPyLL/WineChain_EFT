# Visión

> Actualizado: 06-12-2026

## El problema

Viña WineChain exportó su embarque más importante del año: 50.000 botellas Gran Reserva, valoradas en USD 2,5 millones. En Shanghái y Singapur el lote fue rechazado: el vino se había expuesto a más de 30 °C cuando el contrato exigía de 12 a 16 °C. Al mismo tiempo, en esos mercados aparecieron botellas falsificadas con la marca.

El caso tiene dos fallas distintas:

1. **Una cadena de frío que nadie puede auditar.** La viña, el transporte terrestre, la naviera y el almacén del puerto entregaron planillas y papeles modificables, cada uno con su versión. No hay forma de probar dónde se rompió el rango térmico.
2. **Una identidad que se puede clonar.** Se copian etiquetas y códigos de barra, y se rellenan envases originales. Los sellos físicos y los certificados de origen en papel no dan garantías.

Sin una versión única de los hechos, las partes se culpan entre sí, los importadores congelan los pagos y rescinden contratos, y la viña pierde el 60 % de su facturación anual sin una auditoría neutral con la que defenderse o reclamar al seguro.

## La propuesta

Un contrato inteligente convierte cada lote en un **acuerdo entre cuatro participantes** que nadie puede alterar por su cuenta:

- Cada parte firma con su wallet: el lote no sale sin las cuatro firmas.
- La custodia pasa de mano en mano con dos firmas, y el lote, como NFT, viaja con ella.
- Un oráculo registra la temperatura. Si sale del rango, queda escrito quién tenía el lote.
- El pago del distribuidor queda en garantía y se libera solo según las reglas: a la viña si el lote llega bien, de vuelta al distribuidor si no.
- Cada botella se verifica con una prueba de Merkle y se vende una sola vez.

**Promesa:** lo que sale de la viña es lo que llega a la mesa.

## Usuarios

| Usuario | Qué necesita | Cómo lo usa |
| --- | --- | --- |
| Viña | Demostrar que entregó el lote en rango y que sus botellas son originales | Crea el lote y recibe el pago |
| Transportista y aduana | Que no los culpen de lo que no hicieron | Firman y traspasan la custodia |
| Distribuidor | Pagar solo por un lote que llegó bien y vender botellas auténticas | Deposita al firmar, recibe y vende |
| Comprador y autoridad aduanera | Saber si una botella es original | Verifican el serial y el certificado sin wallet |
| Docente | Evaluar la solución | Lee la portada y prueba `/dapp` en Sepolia |

Todos usan un computador con navegador y MetaMask; la verificación funciona también en el teléfono.

## Alcance de la entrega

- El contrato `WineChain.sol` desplegado en Sepolia, con sus pruebas.
- La portada, que explica el caso y la solución.
- La DApp en `/dapp`: conectar la wallet, operar el acuerdo según el rol y verificar lotes, botellas y certificados.
- El informe y el pitch NABC de la EFT.

## Lo que queda fuera

- **Sensores reales.** El oráculo es una wallet que registra lecturas; en producción serían sensores IoT que firman sus datos o una red de oráculos.
- **La red de producción.** Se propone Hyperledger Besu permisionado entre los miembros del consorcio ([ADR 0002](../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)), pero no se despliega.
- **Datos personales.** El contrato guarda solo direcciones, hashes y datos del lote ([ADR 0007](../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md)).
- **Pagos en dinero real, seguros y trámites aduaneros.** El pago es ETH de prueba.
- **Etiquetas físicas a prueba de clonación.** El serial de la botella se puede copiar; lo que el contrato impide es venderlo dos veces.
