// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/// @title WineChain: trazabilidad de lotes de vino exportado
/// @notice Cada lote es un acuerdo entre cuatro participantes (viña, transportista,
///         aduana y distribuidor) y un NFT que viaja de wallet en wallet con la
///         custodia. El acuerdo empieza cuando los cuatro lo firman; el distribuidor
///         deposita el pago, que se libera a la viña si el lote llega en rango
///         (12–16 °C) y se le devuelve si un oráculo registra una falla térmica.
///         Cada botella se verifica con una prueba de Merkle y se vende una sola vez.
/// @dev Evaluación Final Transversal · BCY0010 Fundamentos de Blockchain · Duoc UC
contract WineChain is ERC721, ReentrancyGuard {
    // ───────────────────────────── Tipos ─────────────────────────────

    enum Rol { Ninguno, Vina, Transportista, Aduana, Distribuidor, Oraculo }

    enum Estado {
        PendienteFirmas, // creado por la viña; faltan firmas
        EnRuta,          // los cuatro firmaron; el lote viaja
        Entregado,       // llegó al distribuidor en rango; se pagó a la viña
        Comprometido,    // falla térmica o entrega vencida; se pagó según quién falló
        Cancelado        // nadie completó las firmas a tiempo
    }

    /// @dev Los campos chicos comparten slot de 32 bytes: botellas con embotellado;
    ///      firmas, tramo y estado; responsableFalla con ultimaTemperatura y lecturas;
    ///      y plazo con enTraspaso.
    struct Lote {
        string codigo;             // identificador del lote, base de los seriales
        string cepa;               // variedad de uva
        uint32 botellas;           // cantidad de botellas del lote
        uint64 embotellado;        // fecha de embotellado (segundos Unix, UTC)
        bytes32 hashCertificado;   // SHA-256 del certificado de origen
        bytes32 raizBotellas;      // raíz de Merkle de los seriales de las botellas
        address[4] cadena;         // viña, transportista, aduana y distribuidor, en orden de custodia
        uint8 firmas;              // un bit por participante de la cadena
        uint8 tramo;               // índice en `cadena` de quien tiene la custodia
        Estado estado;
        uint256 precio;            // monto que deposita el distribuidor (wei)
        address responsableFalla;  // custodio al momento de la falla o del vencimiento
        int16 ultimaTemperatura;   // décimas de °C
        uint32 lecturas;           // cantidad de lecturas del oráculo
        uint64 plazo;              // límite de la fase en curso (firmas o entrega)
        bool enTraspaso;           // el custodio ofreció el lote al siguiente, que aún no lo recibe
    }

    // ───────────────────────────── Estado ─────────────────────────────

    /// @notice Rango térmico exigido, en décimas de °C (12,0 °C a 16,0 °C).
    int16 public constant TEMP_MIN = 120;
    int16 public constant TEMP_MAX = 160;

    uint32 public constant MAX_BOTELLAS = 50_000;
    uint8 public constant LARGO_MIN_CODIGO = 3;
    uint8 public constant LARGO_MAX_CODIGO = 20;
    /// @notice Largo máximo de la cepa en bytes UTF-8 (una letra con tilde ocupa 2).
    uint8 public constant LARGO_MAX_CEPA = 40;

    /// @dev Máscara con las cuatro firmas de la cadena.
    uint8 private constant TODAS_LAS_FIRMAS = 0x0F;

    /// @dev Índice del distribuidor en `cadena`: el último custodio.
    uint8 private constant DISTRIBUIDOR = 3;

    /// @dev Tope de los plazos: así `block.timestamp + plazo` cabe en uint64.
    uint256 private constant PLAZO_MAXIMO = 365 days;

    /// @dev Gas que se reenvía en los pagos automáticos. Alcanza para una wallet
    ///      normal, pero impide que un receptor malicioso consuma todo el gas y
    ///      bloquee el flujo del lote.
    uint256 private constant GAS_PAGO = 50_000;

    address public immutable consorcio;        // registra y da de baja a los participantes
    uint256 public immutable duracionFirmas;   // segundos para completar las firmas
    uint256 public immutable duracionEntrega;  // segundos para entregar el lote
    uint256 public immutable bloqueDespliegue; // desde aquí se buscan los eventos

    uint256 public totalLotes;
    mapping(address => Rol) public rolDe;

    /// @notice Pagos que no se pudieron entregar automáticamente (ver retirar).
    mapping(address => uint256) public pendientes;

    mapping(uint256 => Lote) private _lotes;
    mapping(bytes32 => bool) private _codigoUsado;
    mapping(uint256 => mapping(bytes32 => bool)) private _vendidas;

    // ───────────────────────────── Eventos ─────────────────────────────

    event ParticipanteRegistrado(address indexed cuenta, Rol rol);
    event LoteCreado(uint256 indexed loteId, address indexed vina, string codigo, uint32 botellas, uint256 precio);
    event Firmado(uint256 indexed loteId, address indexed participante, Rol rol);
    event AcuerdoIniciado(uint256 indexed loteId, uint64 plazoEntrega);
    event CustodiaOfrecida(uint256 indexed loteId, address indexed desde, address indexed hacia);
    event CustodiaRecibida(uint256 indexed loteId, address indexed desde, address indexed hacia);
    event Lectura(uint256 indexed loteId, int16 decimas, address indexed custodio);
    event FallaTermica(uint256 indexed loteId, int16 decimas, address indexed responsable);
    event EntregaVencida(uint256 indexed loteId, address indexed responsable);
    event LoteEntregado(uint256 indexed loteId, address indexed distribuidor);
    event LoteCancelado(uint256 indexed loteId);
    event BotellaVendida(uint256 indexed loteId, bytes32 indexed hoja, string serial);
    event PagoPendiente(address indexed destinatario, uint256 monto);
    event Retiro(address indexed destinatario, uint256 monto);

    // ───────────────────────────── Errores ─────────────────────────────

    /// @notice Los plazos del constructor van de 1 minuto a 365 días.
    error PlazoInvalido();
    /// @notice Solo el consorcio registra participantes.
    error SoloConsorcio();
    error DireccionVacia();
    /// @notice `cuenta` no tiene el rol que exige la acción, o se lo revocaron.
    error RolIncorrecto(address cuenta, Rol esperado);
    /// @notice El código admite A–Z, 0–9 y guion, con largo de 3 a 20.
    error CodigoInvalido();
    error CodigoUsado();
    /// @notice La cepa debe tener de 1 a 40 bytes.
    error CepaInvalida();
    /// @notice Un lote tiene de 1 a 50.000 botellas.
    error BotellasInvalidas();
    /// @notice La fecha de embotellado no puede ser cero ni futura.
    error FechaInvalida();
    error HashVacio();
    error PrecioInvalido();
    error LoteInexistente();
    /// @notice La acción no corresponde al estado en que está el lote.
    error EstadoIncorrecto(Estado actual);
    error PlazoVencido();
    error PlazoVigente();
    /// @notice Quien llama no ocupa el puesto de la cadena que exige la acción.
    error NoTeCorresponde();
    error YaFirmaste();
    /// @notice El distribuidor deposita el precio exacto; los demás firman sin enviar Ether.
    error MontoIncorrecto(uint256 esperado);
    error TraspasoYaOfrecido();
    error TraspasoNoOfrecido();
    error BotellaAjena();
    error BotellaYaVendida();
    error SinSaldo();
    error TransferenciaFallida();
    /// @notice El NFT del lote solo cambia de manos por custodia.
    error NoTransferible();

    // ─────────────────────────── Constructor ───────────────────────────

    /// @param _duracionFirmas Segundos para que los cuatro firmen (de 60 a 365 días).
    /// @param _duracionEntrega Segundos para entregar el lote desde que empieza el acuerdo (de 60 a 365 días).
    constructor(uint256 _duracionFirmas, uint256 _duracionEntrega) ERC721("WineChain Lote", "WCL") {
        require(_plazoValido(_duracionFirmas) && _plazoValido(_duracionEntrega), PlazoInvalido());
        consorcio = msg.sender;
        duracionFirmas = _duracionFirmas;
        duracionEntrega = _duracionEntrega;
        bloqueDespliegue = block.number;
    }

    // ─────────────────────── Funciones públicas ───────────────────────

    /// @notice El consorcio registra a un participante con su rol. `Rol.Ninguno` lo da
    ///         de baja: desde ese momento no puede actuar en ningún lote, ni en los que ya firmó.
    function registrarParticipante(address _cuenta, Rol _rol) external {
        require(msg.sender == consorcio, SoloConsorcio());
        require(_cuenta != address(0), DireccionVacia());
        rolDe[_cuenta] = _rol;
        emit ParticipanteRegistrado(_cuenta, _rol);
    }

    /// @notice La viña crea el lote, fija los términos y lo firma. Recibe el NFT del lote.
    /// @param _codigo Mayúsculas, dígitos y guiones (3 a 20). Base de los seriales: `<codigo>-00001`.
    /// @param _embotellado Fecha de embotellado en segundos Unix (no puede ser futura).
    /// @param _hashCertificado SHA-256 del certificado de origen.
    /// @param _raizBotellas Raíz de Merkle de los seriales (StandardMerkleTree, tipo string).
    /// @param _precio Monto en wei que el distribuidor deposita al firmar.
    function crearLote(
        string memory _codigo,
        string memory _cepa,
        uint32 _botellas,
        uint64 _embotellado,
        bytes32 _hashCertificado,
        bytes32 _raizBotellas,
        address _transportista,
        address _aduana,
        address _distribuidor,
        uint256 _precio
    ) external returns (uint256 id) {
        _exigirRol(msg.sender, Rol.Vina);
        _validarDatos(_codigo, _cepa, _botellas, _embotellado, _hashCertificado, _raizBotellas, _precio);
        _exigirRol(_transportista, Rol.Transportista);
        _exigirRol(_aduana, Rol.Aduana);
        _exigirRol(_distribuidor, Rol.Distribuidor);

        _codigoUsado[keccak256(bytes(_codigo))] = true;
        id = ++totalLotes;
        Lote storage l = _lotes[id];
        l.codigo = _codigo;
        l.cepa = _cepa;
        l.botellas = _botellas;
        l.embotellado = _embotellado;
        l.hashCertificado = _hashCertificado;
        l.raizBotellas = _raizBotellas;
        l.cadena = [msg.sender, _transportista, _aduana, _distribuidor];
        l.firmas = 1; // la viña firma al crear
        l.precio = _precio;
        l.plazo = uint64(block.timestamp + duracionFirmas);

        emit LoteCreado(id, msg.sender, _codigo, _botellas, _precio);
        emit Firmado(id, msg.sender, Rol.Vina);
        _mint(msg.sender, id);
    }

    /// @notice Cada participante firma el acuerdo con su wallet. El distribuidor
    ///         firma depositando exactamente el precio. Con las cuatro firmas, el lote sale.
    function firmar(uint256 _id) external payable {
        Lote storage l = _lote(_id);
        _exigirFase(l, Estado.PendienteFirmas);
        uint8 i = _indiceEnCadena(l);
        _exigirRol(msg.sender, Rol(i + 1));
        uint8 bit = uint8(1 << i);
        require(l.firmas & bit == 0, YaFirmaste());
        uint256 esperado = 0;
        if (i == DISTRIBUIDOR) {
            esperado = l.precio;
        }
        require(msg.value == esperado, MontoIncorrecto(esperado));

        l.firmas |= bit;
        emit Firmado(_id, msg.sender, Rol(i + 1));

        if (l.firmas == TODAS_LAS_FIRMAS) {
            l.estado = Estado.EnRuta;
            l.plazo = uint64(block.timestamp + duracionEntrega);
            emit AcuerdoIniciado(_id, l.plazo);
        }
    }

    /// @notice Quien tiene la custodia la ofrece al siguiente de la cadena. Cada cambio
    ///         de manos lleva dos firmas: la de quien entrega y la de quien recibe.
    function entregarCustodia(uint256 _id) external {
        Lote storage l = _lote(_id);
        _exigirFase(l, Estado.EnRuta);
        _exigirPuesto(l, l.tramo);
        require(!l.enTraspaso, TraspasoYaOfrecido());

        l.enTraspaso = true;
        emit CustodiaOfrecida(_id, msg.sender, l.cadena[l.tramo + 1]);
    }

    /// @notice El siguiente de la cadena recibe la custodia ofrecida y el NFT del lote.
    ///         Cuando lo recibe el distribuidor, el lote queda entregado y se paga a la viña.
    function recibirCustodia(uint256 _id) external nonReentrant {
        Lote storage l = _lote(_id);
        _exigirFase(l, Estado.EnRuta);
        uint8 siguiente = l.tramo + 1;
        _exigirPuesto(l, siguiente);
        require(l.enTraspaso, TraspasoNoOfrecido());

        address anterior = l.cadena[l.tramo];
        l.tramo = siguiente;
        l.enTraspaso = false;
        _transfer(anterior, msg.sender, _id);
        emit CustodiaRecibida(_id, anterior, msg.sender);

        if (siguiente == DISTRIBUIDOR) {
            l.estado = Estado.Entregado;
            emit LoteEntregado(_id, msg.sender);
            _pagar(l.cadena[0], l.precio);
        }
    }

    /// @notice El oráculo (sensor IoT) registra una lectura en décimas de °C. Fuera
    ///         del rango, el lote queda comprometido, el custodio de ese momento queda
    ///         como responsable y se reembolsa al distribuidor.
    function registrarTemperatura(uint256 _id, int16 _decimas) external nonReentrant {
        _exigirRol(msg.sender, Rol.Oraculo);
        Lote storage l = _lote(_id);
        _exigirFase(l, Estado.EnRuta);

        address custodio = l.cadena[l.tramo];
        l.ultimaTemperatura = _decimas;
        l.lecturas += 1;
        emit Lectura(_id, _decimas, custodio);

        if (_decimas < TEMP_MIN || _decimas > TEMP_MAX) {
            l.estado = Estado.Comprometido;
            l.responsableFalla = custodio;
            emit FallaTermica(_id, _decimas, custodio);
            _pagar(l.cadena[DISTRIBUIDOR], l.precio);
        }
    }

    /// @notice Aplica las reglas de plazo vencido. Cualquiera puede llamarla: el dinero
    ///         va a la viña o al distribuidor según quién falló, nunca a quien la llama.
    function reclamarTimeout(uint256 _id) external nonReentrant {
        Lote storage l = _lote(_id);
        if (l.estado == Estado.PendienteFirmas) {
            require(block.timestamp > l.plazo, PlazoVigente());
            l.estado = Estado.Cancelado;
            emit LoteCancelado(_id);
            if (l.firmas & (1 << DISTRIBUIDOR) != 0) {
                _pagar(l.cadena[DISTRIBUIDOR], l.precio);
            }
        } else if (l.estado == Estado.EnRuta) {
            require(block.timestamp > l.plazo, PlazoVigente());
            // Con un traspaso ofrecido, la demora es de quien debía recibirlo.
            uint8 culpable = l.tramo;
            if (l.enTraspaso) {
                culpable += 1;
            }
            address responsable = l.cadena[culpable];
            l.estado = Estado.Comprometido;
            l.responsableFalla = responsable;
            emit EntregaVencida(_id, responsable);
            // El dinero va contra el responsable: si el distribuidor no recibió el lote
            // que le ofrecieron, la viña cobra; si no, el distribuidor recupera su depósito.
            address cobra = l.cadena[DISTRIBUIDOR];
            if (culpable == DISTRIBUIDOR) {
                cobra = l.cadena[0];
            }
            _pagar(cobra, l.precio);
        } else {
            revert EstadoIncorrecto(l.estado);
        }
    }

    /// @notice El distribuidor marca una botella como vendida. Una botella se vende
    ///         una sola vez: un serial clonado se detecta en la segunda venta.
    /// @param _prueba Prueba de Merkle del serial contra `raizBotellas`.
    function marcarVendida(uint256 _id, string calldata _serial, bytes32[] calldata _prueba) external {
        Lote storage l = _lote(_id);
        require(l.estado == Estado.Entregado, EstadoIncorrecto(l.estado));
        _exigirPuesto(l, DISTRIBUIDOR);
        bytes32 hoja = _hoja(_serial);
        require(MerkleProof.verifyCalldata(_prueba, l.raizBotellas, hoja), BotellaAjena());
        require(!_vendidas[_id][hoja], BotellaYaVendida());

        _vendidas[_id][hoja] = true;
        emit BotellaVendida(_id, hoja, _serial);
    }

    /// @notice Retira un pago que no se pudo entregar automáticamente.
    function retirar() external nonReentrant {
        uint256 monto = pendientes[msg.sender];
        require(monto > 0, SinSaldo());
        pendientes[msg.sender] = 0;
        emit Retiro(msg.sender, monto);
        (bool ok, ) = payable(msg.sender).call{value: monto}("");
        require(ok, TransferenciaFallida());
    }

    /// @notice Nadie puede autorizar a otro a mover el lote: solo cambia de manos por custodia.
    function approve(address, uint256) public pure override {
        revert NoTransferible();
    }

    /// @notice Nadie puede autorizar a otro a mover el lote: solo cambia de manos por custodia.
    function setApprovalForAll(address, bool) public pure override {
        revert NoTransferible();
    }

    // ─────────────────────── Consultas (gratis) ───────────────────────

    /// @notice Todos los datos de un lote.
    function lote(uint256 _id) external view returns (Lote memory) {
        return _lote(_id);
    }

    /// @notice Dice si un serial pertenece al lote y si ya se vendió.
    function verificarBotella(uint256 _id, string calldata _serial, bytes32[] calldata _prueba)
        external
        view
        returns (bool autentica, bool vendida)
    {
        Lote storage l = _lote(_id);
        bytes32 hoja = _hoja(_serial);
        autentica = MerkleProof.verifyCalldata(_prueba, l.raizBotellas, hoja);
        vendida = _vendidas[_id][hoja];
    }

    // ─────────────────────── Funciones internas ───────────────────────

    /// @dev `_mint` y `_transfer` pasan `auth` en cero. `transferFrom` y
    ///      `safeTransferFrom` pasan a quien llama, y revierten.
    function _update(address _to, uint256 _tokenId, address _auth) internal override returns (address) {
        require(_auth == address(0), NoTransferible());
        return super._update(_to, _tokenId, _auth);
    }

    function _validarDatos(
        string memory _codigo,
        string memory _cepa,
        uint32 _botellas,
        uint64 _embotellado,
        bytes32 _hashCertificado,
        bytes32 _raizBotellas,
        uint256 _precio
    ) private view {
        require(_codigoValido(bytes(_codigo)), CodigoInvalido());
        require(!_codigoUsado[keccak256(bytes(_codigo))], CodigoUsado());
        uint256 largoCepa = bytes(_cepa).length;
        require(largoCepa > 0 && largoCepa <= LARGO_MAX_CEPA, CepaInvalida());
        require(_botellas > 0 && _botellas <= MAX_BOTELLAS, BotellasInvalidas());
        require(_embotellado > 0 && _embotellado <= block.timestamp, FechaInvalida());
        require(_hashCertificado != bytes32(0) && _raizBotellas != bytes32(0), HashVacio());
        require(_precio > 0, PrecioInvalido());
    }

    /// @dev Solo A–Z, 0–9 y guion, con largo entre LARGO_MIN_CODIGO y LARGO_MAX_CODIGO.
    function _codigoValido(bytes memory _c) private pure returns (bool) {
        if (_c.length < LARGO_MIN_CODIGO || _c.length > LARGO_MAX_CODIGO) {
            return false;
        }
        for (uint256 i = 0; i < _c.length; i++) {
            bytes1 b = _c[i];
            bool valido = (b >= "A" && b <= "Z") || (b >= "0" && b <= "9") || b == "-";
            if (!valido) {
                return false;
            }
        }
        return true;
    }

    function _plazoValido(uint256 _segundos) private pure returns (bool) {
        return _segundos >= 1 minutes && _segundos <= PLAZO_MAXIMO;
    }

    /// @dev Igual que StandardMerkleTree de @openzeppelin/merkle-tree con tipo `string`.
    ///      El doble hash impide hacer pasar un nodo interno del árbol por una hoja.
    function _hoja(string calldata _serial) private pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(_serial))));
    }

    function _lote(uint256 _id) private view returns (Lote storage) {
        require(_id > 0 && _id <= totalLotes, LoteInexistente());
        return _lotes[_id];
    }

    /// @dev El lote debe estar en `_estado` y dentro del plazo de esa fase.
    function _exigirFase(Lote storage _l, Estado _estado) private view {
        require(_l.estado == _estado, EstadoIncorrecto(_l.estado));
        require(block.timestamp <= _l.plazo, PlazoVencido());
    }

    function _indiceEnCadena(Lote storage _l) private view returns (uint8) {
        for (uint8 i = 0; i < 4; i++) {
            if (_l.cadena[i] == msg.sender) {
                return i;
            }
        }
        revert NoTeCorresponde();
    }

    /// @dev Quien llama debe ocupar el puesto `_indice` de la cadena y conservar su rol.
    function _exigirPuesto(Lote storage _l, uint8 _indice) private view {
        require(msg.sender == _l.cadena[_indice], NoTeCorresponde());
        _exigirRol(msg.sender, Rol(_indice + 1));
    }

    /// @dev Un participante dado de baja (o con otro rol) ya no actúa, ni en los lotes que firmó.
    function _exigirRol(address _cuenta, Rol _rol) private view {
        require(rolDe[_cuenta] == _rol, RolIncorrecto(_cuenta, _rol));
    }

    /// @dev Pago "push" con respaldo "pull": si el destinatario rechaza el Ether
    ///      (por ejemplo, un contrato sin receive), el monto queda en `pendientes`
    ///      para que lo retire después, y el lote no se bloquea.
    function _pagar(address _a, uint256 _monto) private {
        (bool ok, ) = payable(_a).call{value: _monto, gas: GAS_PAGO}("");
        if (!ok) {
            pendientes[_a] += _monto;
            emit PagoPendiente(_a, _monto);
        }
    }
}
