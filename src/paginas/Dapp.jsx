import Formulario from '../components/Formulario.jsx'
import Pagina from '../components/Pagina.jsx'
import { CONFIG_DEFECTO, contratoConfigurado } from '../dapp/config.js'
import { REDES } from '../dapp/redes.js'

/** Consultar un lote: lo primero que se puede hacer, sin wallet. */
export const CONSULTA = {
  accion: 'consultar-lote',
  titulo: 'Consultar un lote',
  ayuda: 'Su estado, quién lo tiene, quién firmó y su historial, leídos directo del contrato.',
  toolname: 'consultar_lote',
  tooldescription:
    'Consulta un lote en el contrato WineChain. Responde su estado y quién tiene la custodia, y muestra sus datos, las firmas de los cuatro participantes y su historial.',
  campos: ['idLote'],
  boton: 'Consultar',
}

/** Las verificaciones que hace cualquiera: un comprador, una aduana, el docente. */
export const VERIFICACIONES = [
  {
    accion: 'verificar-botella',
    titulo: 'Verificar una botella',
    ayuda: 'Comprueba con su prueba de Merkle si el serial es del lote y si ya se vendió.',
    toolname: 'verificar_botella',
    tooldescription:
      'Verifica en el contrato WineChain si el serial de una botella pertenece al lote y si ya se vendió. Responde si es original y si está disponible.',
    campos: ['idLote', 'serial'],
    boton: 'Verificar la botella',
  },
  {
    accion: 'verificar-certificado',
    titulo: 'Verificar un certificado',
    ayuda: 'Calcula el SHA-256 del texto y lo compara con el hash que guardó la viña.',
    toolname: 'verificar_certificado',
    tooldescription:
      'Calcula el SHA-256 del texto de un certificado de origen y lo compara con el hash guardado en el lote. Responde si coinciden y muestra los dos hashes.',
    campos: ['idLote', 'certificado'],
    boton: 'Verificar el certificado',
  },
]

/** Las acciones que firman, en el orden del acuerdo. Cada una dice qué wallet la firma. */
export const OPERACIONES = [
  {
    accion: 'registrar-participante',
    titulo: 'Registrar un participante',
    ayuda: 'Firma el consorcio. Asigna un rol a una wallet o se lo quita.',
    toolname: 'registrar_participante',
    tooldescription:
      'Registra una wallet con su rol en el consorcio WineChain, o la da de baja. La persona confirma la transacción con la wallet del consorcio. Responde si quedó registrada.',
    campos: ['cuenta', 'rol'],
    boton: 'Registrar',
  },
  {
    accion: 'crear-lote',
    titulo: 'Crear un lote',
    ayuda:
      'Firma la viña. Fija los términos del acuerdo y cuenta como la primera firma; recibe el NFT del lote. Del certificado solo se guarda su hash, y de las botellas, la raíz de Merkle de sus seriales.',
    toolname: 'crear_lote',
    tooldescription:
      'Crea un lote de vino en el contrato WineChain con sus términos: código, cepa, botellas, fecha de embotellado, certificado de origen, precio y las wallets del transportista, la aduana y el distribuidor. La persona confirma con la wallet de la viña. Responde el número del lote creado.',
    campos: ['codigo', 'cepa', 'botellas', 'embotellado', 'precio', 'certificado', 'transportista', 'aduana', 'distribuidor'],
    boton: 'Crear el lote',
    ancho: true,
  },
  {
    accion: 'firmar-acuerdo',
    titulo: 'Firmar el acuerdo',
    ayuda:
      'Firman el transportista, la aduana y el distribuidor: firmar es aceptar los términos. El distribuidor deposita el precio en garantía al firmar; la DApp lo agrega sola. Con la cuarta firma, el lote sale en ruta.',
    toolname: 'firmar_acuerdo',
    tooldescription:
      'Firma el acuerdo de un lote con la wallet conectada; si es la del distribuidor, deposita el precio en garantía. La persona confirma en su wallet. Responde si la firma quedó registrada.',
    campos: ['idLote'],
    boton: 'Firmar',
  },
  {
    accion: 'entregar-custodia',
    titulo: 'Entregar la custodia',
    ayuda: 'Firma quien tiene el lote. Se lo ofrece al siguiente de la cadena, que debe recibirlo.',
    toolname: 'entregar_custodia',
    tooldescription:
      'Ofrece la custodia de un lote al siguiente participante de la cadena. La persona confirma con la wallet de quien tiene el lote. Responde si la oferta quedó registrada.',
    campos: ['idLote'],
    boton: 'Ofrecer al siguiente',
  },
  {
    accion: 'recibir-custodia',
    titulo: 'Recibir la custodia',
    ayuda: 'Firma el siguiente de la cadena. Recibe el lote y su NFT; si es el distribuidor, la viña cobra.',
    toolname: 'recibir_custodia',
    tooldescription:
      'Recibe la custodia ofrecida de un lote y su NFT. La persona confirma con la wallet del siguiente participante. Responde si la recepción quedó registrada.',
    campos: ['idLote'],
    boton: 'Recibir el lote',
  },
  {
    accion: 'registrar-temperatura',
    titulo: 'Registrar una temperatura',
    ayuda:
      'Firma el oráculo: el sensor del contenedor. Fuera de 12 a 16 °C, el lote queda comprometido, responde quien lo tenía y el distribuidor recupera su depósito.',
    toolname: 'registrar_temperatura',
    tooldescription:
      'Registra una lectura de temperatura del contenedor de un lote en ruta. La persona confirma con la wallet del oráculo. Responde la lectura y la fase en que quedó el lote.',
    campos: ['idLote', 'temperatura'],
    boton: 'Registrar la lectura',
  },
  {
    accion: 'vender-botella',
    titulo: 'Vender una botella',
    ayuda: 'Firma el distribuidor, con el lote entregado. Cada serial se vende una vez: una segunda venta delata una botella clonada.',
    toolname: 'vender_botella',
    tooldescription:
      'Marca como vendida una botella de un lote entregado, con la prueba de Merkle de su serial. La persona confirma con la wallet del distribuidor. Responde si la venta quedó registrada.',
    campos: ['idLote', 'serial'],
    boton: 'Vender la botella',
  },
  {
    accion: 'reclamar-plazo',
    titulo: 'Reclamar un plazo vencido',
    ayuda: 'Lo puede firmar cualquiera. Cierra el lote según quién falló; el dinero nunca va a quien reclama.',
    toolname: 'reclamar_plazo_vencido',
    tooldescription:
      'Cierra un lote cuyo plazo de firmas o de entrega venció, y paga según quién falló. La persona confirma con cualquier wallet. Responde la fase en que quedó el lote.',
    campos: ['idLote'],
    boton: 'Reclamar',
  },
]

/** La DApp: lo que se puede hacer sin wallet primero, y después lo que se firma. */
export default function Dapp() {
  const red = REDES[CONFIG_DEFECTO.red]
  const contrato = CONFIG_DEFECTO.contrato
  return (
    <Pagina>
      <div data-dapp="">
        <section className="portada">
          <h1>Consulta, verifica y firma un lote</h1>
          <p>
            Sin wallet puedes revisar cualquier lote y comprobar una botella o un certificado. Para firmar, conecta MetaMask
            con la wallet de tu rol.
          </p>
        </section>

        <section className="seccion" aria-labelledby="titulo-wallet">
          <h2 id="titulo-wallet">Red y wallet</h2>
          <p className="wc-ayuda">
            Red <strong data-red="">{red.nombre}</strong> · contrato{' '}
            <a data-enlace-contrato="" href={`${red.exploradorUrl}/address/${contrato}`}>
              <code>{contrato}</code>
            </a>
          </p>
          <p className="wc-aviso" data-aviso-contrato="" hidden={contratoConfigurado(contrato)}>
            El contrato todavía no está desplegado en esta red: las consultas no encontrarán lotes.
          </p>
          <div className="wc-barra-wallet" data-estado-wallet="espectador">
            <p className="wc-barra-wallet__texto" data-wallet="">
              Modo espectador: lees el contrato sin firmar nada.
            </p>
            <button type="button" className="wc-boton" data-boton="conectar">
              Conectar wallet
            </button>
            <button type="button" className="wc-boton wc-boton--secundario" data-boton="retirar" hidden>
              Retirar pagos
            </button>
            <p className="wc-formulario__resultado" data-resultado="wallet" role="status" aria-live="polite" />
          </div>
        </section>

        <section className="seccion" aria-labelledby="titulo-consultar">
          <h2 id="titulo-consultar">Consultar y verificar</h2>
          <Formulario {...CONSULTA} consulta />
          <article className="wc-ficha" data-ficha="" aria-labelledby="titulo-ficha" hidden>
            <h3 id="titulo-ficha" data-ficha-titulo="">
              Lote
            </h3>
            <dl className="wc-datos" data-ficha-datos="" />
            <h4>Participantes</h4>
            <ol className="wc-cadena" data-ficha-cadena="" />
            <h4>Historial</h4>
            <ol className="wc-historial" data-ficha-historial="" />
            <p className="wc-ayuda">
              <a data-ficha-etherscan="" href={`${red.exploradorUrl}/address/${contrato}#events`}>
                Todos los eventos del contrato en Etherscan
              </a>
            </p>
          </article>
          <div className="wc-rejilla">
            {VERIFICACIONES.map((verificacion) => (
              <Formulario key={verificacion.accion} {...verificacion} consulta />
            ))}
          </div>
        </section>

        <section className="seccion" aria-labelledby="titulo-operar">
          <h2 id="titulo-operar">Operar el acuerdo</h2>
          <p>
            Cada acción la firma con su wallet el participante indicado, y el contrato rechaza a cualquier otro. Los términos
            los fija la viña al crear el lote; los demás los aceptan al firmar.
          </p>
          <div className="wc-rejilla">
            {OPERACIONES.map(({ accion, ...operacion }) => (
              <Formulario key={accion} accion={accion} {...operacion}>
                {accion === 'crear-lote' && (
                  <div className="wc-vista-previa">
                    <p>
                      SHA-256 del certificado: <code data-vista="hash">—</code>
                    </p>
                    <p>
                      Raíz de Merkle de los seriales: <code data-vista="raiz">—</code>
                    </p>
                  </div>
                )}
              </Formulario>
            ))}
          </div>
        </section>
      </div>
    </Pagina>
  )
}
