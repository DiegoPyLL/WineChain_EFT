import Pagina, { RUTA_DAPP } from '../components/Pagina.jsx'

/** Las cifras del caso: lo que costó no tener una sola versión de los hechos. */
export const CIFRAS = [
  { valor: 'USD 2,5 M', texto: '50.000 botellas Gran Reserva rechazadas en Shanghái y Singapur' },
  { valor: '60 %', texto: 'de la facturación anual perdida, con los pagos congelados' },
  { valor: '12–16 °C', texto: 'el rango que exigía el contrato; el vino llegó expuesto a más de 30 °C', frio: true },
]

/** Las dos fallas del caso, que el proyecto resuelve por separado. */
export const FALLAS = [
  {
    titulo: 'Una cadena de frío que nadie puede auditar',
    texto:
      'La viña, el transporte, la naviera y el almacén entregaron planillas y papeles modificables, cada uno con su propia versión. Con reportes contradictorios, nadie puede probar dónde se rompió el rango térmico ni quién responde por el lote.',
  },
  {
    titulo: 'Botellas clonadas con la marca',
    texto:
      'En destino circulan etiquetas y códigos de barra copiados, y envases originales rellenados con vino adulterado. Los sellos físicos y los certificados de origen en papel no le dan garantías al comprador ni a la aduana.',
  },
]

/** Los nodos de la red: cada participante firma con su wallet y ve el mismo registro. */
export const NODOS = [
  { nombre: 'Viña', texto: 'Crea el lote, fija los términos y recibe el pago si llega en rango.' },
  { nombre: 'Transportista', texto: 'Recibe la custodia en bodega y la entrega en el puerto.' },
  { nombre: 'Aduana', texto: 'Recibe el lote en destino y lo entrega al distribuidor.' },
  { nombre: 'Distribuidor', texto: 'Deposita el pago al firmar y vende cada botella una sola vez.' },
  { nombre: 'Oráculo', texto: 'El sensor del contenedor: registra la temperatura en cada tramo.' },
]

/** Base de datos central frente a un registro compartido, punto por punto. */
export const COMPARACION = [
  ['Quién controla el registro', 'Una de las partes, que es juez y parte', 'Nadie por separado: lo validan todos'],
  ['Cambiar un dato pasado', 'Se puede, sin dejar rastro', 'Rompe la cadena de hashes y se detecta'],
  ['Si una parte no coopera', 'Las demás pierden el acceso a la evidencia', 'Las demás siguen operando con su copia'],
  ['En una disputa', 'Su versión contra la de los demás', 'Una sola versión, firmada por cada parte'],
]

/** Lo que la pauta pide que tenga la aplicación, y dónde está en el contrato. */
export const ACUERDO = [
  {
    titulo: 'Participantes',
    texto: 'El consorcio registra cada wallet con su rol. Cada lote fija su cadena: viña, transportista, aduana y distribuidor.',
  },
  {
    titulo: 'Términos y condiciones',
    texto: 'Código, cepa, botellas, fecha de embotellado, hash del certificado, raíz de Merkle, precio y el rango de 12 a 16 °C.',
  },
  {
    titulo: 'Funciones',
    texto: 'Firmar, entregar y recibir la custodia, registrar la temperatura, reclamar un plazo vencido, vender una botella y retirar un pago.',
  },
  {
    titulo: 'Estado',
    texto: 'Pendiente de firmas, en ruta, entregado, comprometido o cancelado, con el custodio, las lecturas y cada evento a la vista.',
  },
  {
    titulo: 'Firma digital para iniciar',
    texto: 'El lote no sale sin las cuatro firmas. Con la última, el contrato emite AcuerdoIniciado y abre el plazo de entrega.',
  },
]

/** El recorrido de un lote, de la bodega a la venta. */
export const PASOS = [
  'La viña crea el lote: recibe el NFT y su firma queda contada.',
  'El transportista, la aduana y el distribuidor firman con su wallet. El distribuidor deposita el precio, que queda en garantía.',
  'Con la cuarta firma el lote sale en ruta. Cada traspaso lleva dos firmas: quien entrega y quien recibe, y el NFT pasa a quien recibe.',
  'El oráculo registra la temperatura. Una lectura fuera de rango deja el lote comprometido y al custodio de ese momento como responsable.',
  'Si el distribuidor recibe el lote en rango y a tiempo, el contrato le paga a la viña sin intermediarios.',
  'Cada botella se vende con su prueba de Merkle. Un serial clonado se rechaza en la segunda venta.',
]

/** Las piezas de criptografía que sostienen la confianza. */
export const SEGURIDAD = [
  {
    titulo: 'SHA-256: el certificado no cambia',
    texto: 'El hash del certificado de origen queda en el lote. La DApp calcula el del documento que recibe y los compara: un solo carácter distinto y no coinciden.',
  },
  {
    titulo: 'Firmas ECDSA: cada acción tiene autor',
    texto: 'Cada transacción va firmada con la llave privada de su wallet, sobre secp256k1. El contrato sabe quién actuó por msg.sender y nadie puede firmar por otro.',
  },
  {
    titulo: 'Árbol de Merkle: 50.000 botellas en 32 bytes',
    texto: 'La viña publica una sola raíz que resume todos los seriales. Para probar que una botella es del lote bastan unos 16 hashes.',
  },
  {
    titulo: 'Doble gasto: una botella, una venta',
    texto: 'Como una salida UTXO, cada serial se gasta una vez: la segunda venta del mismo serial revierte. Una copia de la etiqueta no sirve.',
  },
]

/** El marco normativo chileno que toca al proyecto. */
export const NORMATIVA = [
  {
    titulo: 'Ley 21.719: datos personales',
    texto:
      'Publicada el 13 de diciembre de 2024. La Ley 21.855 postergó su entrada en vigencia al 15 de octubre de 2027. El contrato no guarda datos personales: solo direcciones seudónimas, hashes y datos del lote. Quién está detrás de cada wallet queda fuera de la cadena.',
  },
  {
    titulo: 'Ley 21.663: ciberseguridad e infraestructura crítica',
    texto:
      'Publicada el 8 de abril de 2024. Si la aduana o la logística portuaria se califican como servicio esencial u operador de importancia vital, deben gestionar sus riesgos y reportar incidentes. Un registro sin punto único de falla y con cada acción firmada ayuda a cumplirlo.',
  },
]

export default function Inicio() {
  return (
    <Pagina>
      <section className="portada">
        <h1>Lo que sale de la viña es lo que llega a la mesa</h1>
        <p>
          Un acuerdo entre la viña, el transporte, la aduana y el distribuidor, con la cadena de frío y el origen de cada
          botella en un registro que nadie puede alterar.
        </p>
        <div className="acciones">
          <a className="boton" href={RUTA_DAPP}>
            Abrir la DApp
          </a>
          <a className="boton boton--secundario" href="#acuerdo">
            Ver cómo funciona
          </a>
        </div>
      </section>

      <section className="seccion" id="problema" aria-labelledby="titulo-problema">
        <p className="antetitulo">El problema</p>
        <h2 id="titulo-problema">Un lote de USD 2,5 millones y nadie que responda</h2>
        <ul className="cifras">
          {CIFRAS.map(({ valor, texto, frio }) => (
            <li key={valor} className={frio ? 'cifra cifra--frio' : 'cifra'}>
              <strong>{valor}</strong>
              <span>{texto}</span>
            </li>
          ))}
        </ul>
        <div className="tarjetas">
          {FALLAS.map(({ titulo, texto }) => (
            <article key={titulo} className="tarjeta">
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
        <p>
          Sin una versión única de los hechos, las partes se culpan entre sí y la viña no tiene una auditoría neutral con la
          que defenderse ni reclamar al seguro.
        </p>
      </section>

      <section className="seccion" id="recorrido" aria-labelledby="titulo-recorrido">
        <p className="antetitulo">La red</p>
        <h2 id="titulo-recorrido">Un registro que todos comparten, no que alguien guarda</h2>
        <p className="entrada">
          Cada participante es un nodo de una red entre pares (P2P): firma sus propias acciones y ve el mismo historial que los
          demás, sin un servidor central que lo administre.
        </p>
        <ul className="tarjetas">
          {NODOS.map(({ nombre, texto }) => (
            <li key={nombre} className="tarjeta">
              <h3>{nombre}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ul>
        <h3>Por qué no basta una base de datos central</h3>
        <div className="tabla">
          <table>
            <caption>Base de datos central frente a un registro compartido</caption>
            <thead>
              <tr>
                <th scope="col">Punto</th>
                <th scope="col">Base de datos central</th>
                <th scope="col">Registro compartido</th>
              </tr>
            </thead>
            <tbody>
              {COMPARACION.map(([punto, central, compartido]) => (
                <tr key={punto}>
                  <th scope="row">{punto}</th>
                  <td>{central}</td>
                  <td>{compartido}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Consistencia antes que disponibilidad</h3>
        <p>
          El teorema CAP dice que, cuando la red se parte, un sistema distribuido debe elegir entre consistencia y
          disponibilidad. Entre Chile y Shanghái la red se va a partir, así que elegimos consistencia (CP): un registro de
          temperatura que muestra valores distintos según a quién se le pregunte no sirve como prueba. El costo son unos segundos
          de espera para confirmar cada bloque.
        </p>
        <p>
          La demo corre en Sepolia, la red de prueba pública de Ethereum. En producción proponemos una red Hyperledger Besu
          permisionada entre los miembros del consorcio, con consenso QBFT, que ejecuta el mismo contrato.
        </p>
      </section>

      <section className="seccion" id="acuerdo" aria-labelledby="titulo-acuerdo">
        <p className="antetitulo">El contrato</p>
        <h2 id="titulo-acuerdo">Cuatro firmas, un NFT y un pago en garantía</h2>
        <p className="entrada">
          Cada lote es un acuerdo en un contrato inteligente y un NFT ERC-721 que viaja de wallet en wallet con la custodia.
        </p>
        <div className="tarjetas">
          {ACUERDO.map(({ titulo, texto }) => (
            <article key={titulo} className="tarjeta">
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
        <h3>El recorrido de un lote</h3>
        <ol className="pasos">
          {PASOS.map((paso) => (
            <li key={paso}>{paso}</li>
          ))}
        </ol>
        <div className="acciones cierre">
          <a className="boton" href={RUTA_DAPP}>
            Probar el acuerdo en la DApp
          </a>
        </div>
      </section>

      <section className="seccion" id="seguridad" aria-labelledby="titulo-seguridad">
        <p className="antetitulo">Seguridad y normativa</p>
        <h2 id="titulo-seguridad">Confianza que se puede comprobar</h2>
        <div className="tarjetas">
          {SEGURIDAD.map(({ titulo, texto }) => (
            <article key={titulo} className="tarjeta">
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
        <h3>Marco normativo en Chile</h3>
        <div className="tarjetas">
          {NORMATIVA.map(({ titulo, texto }) => (
            <article key={titulo} className="tarjeta">
              <h4>{titulo}</h4>
              <p>{texto}</p>
            </article>
          ))}
        </div>
      </section>
    </Pagina>
  )
}
