# Banco de preguntas EA3

Preguntas probables de la defensa sobre la EA3: riesgos y oportunidades de tokens, DAO y NFT (IL3.1, IE8), oráculos y servicios complementarios (IL3.2, IE9), casos de uso de la confianza distribuida (IL3.3, IE10) y marco normativo y adopción (IL3.4, IE11). Cada respuesta tiene los puntos clave y cómo se aplican en WineChain.

La defensa es individual: cada integrante debe poder responder todas. Las respuestas se dicen con palabras propias; esto es una guía para estudiar, no un guion.

El análisis completo de riesgos, oportunidades y sostenibilidad está en [riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md).

---

## Riesgos y oportunidades de tokens, DAO y NFT (IL3.1 · IE8)

### 1. ¿Qué tokens usa WineChain y por qué no tiene un token propio?

- **El lote es un NFT ERC-721** que no se puede transferir: solo pasa al siguiente custodio. Funciona como un recibo de custodia.
- **Las botellas no son tokens:** son hojas de un árbol de Merkle, y cada una se vende una sola vez.
- **El pago es ETH en garantía;** en producción sería una stablecoin.
- **No hay un token fungible propio ni uno de gobernanza.** Un token especulativo no resuelve ni la cadena de frío ni las botellas clonadas, y agrega riesgo regulatorio y de precio.

### 2. ¿Cuáles son los principales riesgos del modelo?

- **El oráculo es de confianza:** el contrato cree lo que registra la wallet del oráculo.
- **La cadena garantiza integridad, no verdad:** un dato falso queda guardado para siempre, aunque con su autor.
- **El consorcio es una sola wallet:** puede registrar participantes falsos.
- **Llaves:** quien roba una llave actúa como el participante.
- **Contrato inmutable:** un error no se corrige; se despliega otro contrato.
- **Privacidad:** en Sepolia todo es público.

**En WineChain:** cada riesgo tiene su mitigación hoy y su versión de producción en la [tabla de riesgos](../riesgos-y-oportunidades.md#riesgos).

### 3. ¿Qué oportunidades abre para la economía digital?

- **Pagos automáticos** sin carta de crédito ni notario para el lote que llega bien.
- **Seguros paramétricos:** pagar automáticamente cuando la temperatura sale de rango.
- **Financiamiento:** un lote con historial verificable puede respaldar un crédito de exportación.
- **Mercado secundario:** un comprador de vinos finos verifica que la botella es original y que no se vendió antes.

### 4. ¿El NFT del lote le da a su dueño la propiedad de la marca o del vino?

- No. El NFT registra **quién tiene la custodia**. La marca, la denominación de origen y el contrato de compraventa siguen fuera de la cadena.
- Un NFT no transfiere propiedad intelectual salvo que un contrato legal lo diga. Por eso el de WineChain no se puede vender ni aprobar: no se confunde con un coleccionable.
- **Contra la falsificación de marca:** solo este contrato acuña lotes y solo la viña registrada los crea. Un NFT «de la viña» acuñado por otro contrato no pasa la verificación.

### 5. ¿Es sostenible? ¿No gasta mucha energía una blockchain?

- **Ambiental:** Ethereum pasó a prueba de participación en septiembre de 2022 y gasta ≈ 99,9 % menos energía. En producción, Besu con QBFT corre en unos pocos nodos del consorcio, sin minería.
- **Económica:** un lote completo cuesta 896.279 de gas en Hardhat, entre los cuatro. En Sepolia crear estado cuesta de 5 a 7 veces más: el primer `crearLote` real gastó 2.020.226, 0,003 ETH con la propina por defecto de MetaMask. Aun así es una fracción mínima del valor de un lote, y en Besu no hay comisión. Vender una botella cuesta casi lo mismo en un lote de 4 que en uno de 50.000, por el árbol de Merkle.
- **Técnica:** estándares (ERC-721) y bibliotecas auditadas de OpenZeppelin; sin dueño que cambie las reglas.

### 6. ¿Qué pasa si un falsificador copia el serial de una botella que todavía no se vende?

- El falsificador puede vender primero la copia: el contrato no distingue el vidrio, solo el serial.
- Pero cuando el distribuidor vende la botella original, **esa venta revierte con `BotellaYaVendida`**: el clon queda delatado, con el lote y la fecha de la primera venta.
- **Límite honesto:** el serial impreso se puede copiar. En producción iría bajo un sello que se rompe al abrir, o en una etiqueta NFC que firma con su propia llave.

### 7. ¿Usarían una DAO? ¿Qué riesgos tiene?

- **Hoy** el consorcio es una wallet: simple para la demo, pero un punto de confianza.
- **En producción:** una multisig de las empresas y, más adelante, una DAO que vote el ingreso de nuevas viñas o distribuidores.
- **Riesgos de una DAO:** baja participación en las votaciones, captura por quien tenga más votos y un estatus legal todavía difuso en Chile.

---

## Oráculos y servicios complementarios (IL3.2 · IE9)

### 8. ¿Qué es el problema del oráculo?

- Un contrato solo ve lo que está en la cadena. No puede leer un sensor ni llamar a una API, porque todos los nodos deben llegar al mismo resultado al ejecutarlo.
- Un **oráculo** trae el dato de fuera y lo escribe con una transacción firmada. El contrato hereda la confianza del oráculo: si el oráculo miente, el contrato decide mal.

### 9. ¿Cómo es el oráculo de WineChain?

- Una wallet con rol `Oraculo` llama `registrarTemperatura(id, décimas)`. Es el servicio de sensores del consorcio.
- Fuera de 12 a 16 °C, el contrato deja el lote comprometido, guarda como responsable a quien lo tenía y reembolsa al distribuidor.
- Cada lectura queda en un evento `Lectura` con el custodio de ese momento: eso es la trazabilidad de la cadena de frío.

### 10. ¿Por qué no usaron Chainlink?

- Chainlink entrega datos públicos (precios, clima) agregados de muchas fuentes. **No existe un dato público de la temperatura de un contenedor:** el sensor es nuestro.
- Para la demo basta una wallet. En producción, el sensor firmaría cada lectura con su propia llave, y una red de oráculos podría agregar varios sensores y tomar la mediana para que uno solo no decida.

### 11. ¿Qué otros servicios complementarios usa la solución?

- **MetaMask:** guarda las llaves y firma.
- **Un RPC público (Tenderly):** la DApp lee Sepolia sin wallet, con el historial completo de eventos.
- **Etherscan:** explorador y auditoría pública; muestra el código verificado, los eventos y el NFT pasando de mano en mano.
- **Remix:** compila y despliega el contrato.
- **IPFS** sería el siguiente paso para guardar el certificado completo fuera de la cadena, con su hash en el lote.

---

## Casos de uso de la confianza distribuida (IL3.3 · IE10)

### 12. ¿Por qué este caso necesita blockchain y no una base de datos?

- Las partes **no confían entre sí**: la viña, el transporte, la naviera y el almacén entregaron cuatro versiones de la temperatura.
- Si la base de datos es de una de ellas, esa parte es juez y parte en la disputa de los USD 2,5 millones.
- Con un registro compartido, firmado por cada parte y sin dueño, hay **una sola versión de los hechos**: quién tenía el lote cuando se rompió la cadena de frío.
- **Criterio:** blockchain se justifica cuando hay varias partes que escriben, no confían entre sí y no aceptan un intermediario. Si una sola parte escribe, basta una base de datos.

### 13. ¿Cómo mejora la trazabilidad, en concreto?

- Cada cambio de manos lleva dos firmas y mueve el NFT: el recorrido del lote queda en *Token Transfers* de Etherscan.
- Cada lectura de temperatura guarda quién tenía el lote.
- Ante una falla, `responsableFalla` dice quién responde, sin peritaje.
- Cada botella se verifica en segundos con su prueba de Merkle.

### 14. ¿Qué otros casos de uso de confianza distribuida conocen? ¿En qué se parecen?

- **Banca y pagos:** Bitcoin resolvió el doble gasto sin un banco. WineChain aplica el mismo principio a una botella: un serial se «gasta» una vez.
- **Identidad digital:** credenciales verificables que el titular muestra sin que el emisor intervenga. Una wallet por rol es una identidad seudónima de ese tipo.
- **Gobernanza:** votaciones y DAO con reglas públicas.
- **Cadenas de suministro:** IBM Food Trust redujo el rastreo de un lote de mangos de Walmart de días a segundos. Es el antecedente directo de WineChain.

### 15. ¿Qué aprendieron de los proyectos que fracasaron?

- **TradeLens** (Maersk e IBM), para el transporte marítimo, cerró a comienzos de 2023: las otras navieras no se sumaron a una plataforma controlada por un competidor.
- **Lección:** la tecnología no basta; cada participante debe ganar algo y nadie debe ser dueño del registro. Por eso WineChain propone un consorcio donde cada parte opera un nodo.

---

## Marco normativo y desafíos de adopción (IL3.4 · IE11)

### 16. ¿Cómo se inserta WineChain en la ley de datos personales?

- La **Ley 21.719** (publicada en diciembre de 2024) rige desde el **15 de octubre de 2027**, por la postergación de la Ley 21.855. Da derechos de rectificación y supresión.
- Una blockchain no se puede borrar: un dato personal en la cadena haría imposible cumplir esos derechos. El RGPD europeo (artículo 17, derecho de supresión) tiene la misma tensión.
- **En WineChain:** el contrato no guarda nombres, RUT ni correos; solo direcciones seudónimas, hashes y datos del lote ([ADR 0007](../../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md)). Quién está detrás de cada wallet lo sabe el consorcio, fuera de la cadena, donde sí se puede corregir y borrar.
- **Ojo:** una dirección seudónima puede llegar a ser dato personal si se puede vincular a una persona natural. Por eso las wallets son de las empresas, no de personas.

### 17. ¿Qué tiene que ver la ley de ciberseguridad?

- La **Ley 21.663** (abril de 2024) obliga a los servicios esenciales y a los operadores de importancia vital a gestionar riesgos y reportar incidentes.
- Si la aduana o la logística portuaria se califican así, WineChain ayuda: sin punto único de falla, cada acción firmada y un historial que no se puede borrar para investigar un incidente.
- También exige más: proteger las llaves (son la identidad) y tener un plan si cae un nodo.

### 18. ¿Una firma con wallet vale legalmente en Chile?

- La **Ley 19.799** reconoce la firma electrónica. Una firma con wallet es, al menos, una **firma electrónica simple**: identifica al autor y prueba que el mensaje no cambió.
- Para algunos actos se exige **firma electrónica avanzada**, emitida por un prestador acreditado. Una wallet no lo es.
- **Desafío de adopción:** vincular cada wallet con la empresa por un contrato del consorcio, firmado fuera de la cadena, para que lo firmado en la cadena obligue a las partes.

### 19. ¿Y la regulación de criptoactivos?

- En Chile, la **Ley 21.521 (Fintec)** regula los servicios financieros basados en tecnología, como la custodia y la intermediación, y trata a los criptoactivos como instrumentos financieros bajo la supervisión de la CMF.
- En la Unión Europea, el reglamento **MiCA** (2023/1114) regula los criptoactivos y deja fuera los NFT únicos y no fungibles.
- **En WineChain:** el NFT del lote es único y no se vende, y el pago va directo entre las partes. En producción, pagar con una stablecoin sí entra en esa regulación.

### 20. ¿Cuáles son los desafíos reales de adopción?

- **Que todos firmen:** la naviera y la aduana deben operar una wallet, y eso es un cambio de proceso.
- **Llaves:** perder una es perder la identidad; requiere wallets de hardware y procedimientos.
- **Integración:** conectar con los sistemas existentes, como el certificado de origen o la ventanilla única de comercio exterior.
- **Costos:** operar nodos y pagar gas; en Besu no hay comisión, pero sí infraestructura.
- **Gobierno del consorcio:** quién entra, quién sale y cómo se decide.
- **Sensores:** el oráculo confiable cuesta más que la blockchain.

### 21. ¿Hay aspectos éticos?

- **Transparencia contra privacidad:** se publica lo necesario para la confianza, no más.
- **Responsabilidad automática:** el contrato culpa al custodio de turno. Si el sensor falla, culpa a un inocente. Por eso el resultado es una evidencia para resolver la disputa, no una sentencia.
- **Exclusión:** una viña pequeña sin recursos para operar wallets podría quedar fuera del mercado. El consorcio debe ofrecer la operación como servicio.
