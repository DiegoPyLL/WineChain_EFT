// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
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
contract WineChain is ERC721, Ownable, ReentrancyGuard {
    // ───────────────────────────── Tipos ─────────────────────────────

    enum Rol { Ninguno, Vina, Transportista, Aduana, Distribuidor, Oraculo }

    enum Estado {
        PendienteFirmas, // creado por la viña; faltan firmas
        EnRuta,          // los cuatro firmaron; el lote viaja
        Entregado,       // llegó al distribuidor en rango; se pagó a la viña
        Comprometido,    // falla térmica o entrega vencida; se reembolsó al distribuidor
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
    event LoteCancelado(uint256 indexed loteId, string motivo);
    event BotellaVendida(uint256 indexed loteId, bytes32 indexed hoja, string serial);
    event PagoPendiente(address indexed destinatario, uint256 monto);
    event Retiro(address indexed destinatario, uint256 monto);

    // ─────────────────────────── Constructor ───────────────────────────

    /// @param _duracionFirmas Segundos para que los cuatro firmen (de 60 a 365 días).
    /// @param _duracionEntrega Segundos para entregar el lote desde que empieza el acuerdo (de 60 a 365 días).
    constructor(uint256 _duracionFirmas, uint256 _duracionEntrega)
        ERC721("WineChain Lote", "WCL")
        Ownable(msg.sender)
    {
        require(_duracionFirmas >= 1 minutes && _duracionEntrega >= 1 minutes, "Plazo minimo: 1 minuto");
        require(_duracionFirmas <= PLAZO_MAXIMO && _duracionEntrega <= PLAZO_MAXIMO, "Plazo maximo: 365 dias");
        duracionFirmas = _duracionFirmas;
        duracionEntrega = _duracionEntrega;
        bloqueDespliegue = block.number;
    }

    // ─────────────────────── Funciones públicas ───────────────────────

    /// @notice El consorcio registra a un participante con su rol. `Rol.Ninguno` lo da
    ///         de baja: desde ese momento no puede actuar en ningún lote, ni en los que ya firmó.
    function registrarParticipante(address _cuenta, Rol _rol) external onlyOwner nonReentrant {
        require(_cuenta != address(0), "Direccion vacia");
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
    ) external nonReentrant returns (uint256 id) {
        require(rolDe[msg.sender] == Rol.Vina, "Solo una vina crea lotes");
        _validarDatos(_codigo, _cepa, _botellas, _embotellado, _hashCertificado, _raizBotellas, _precio);
        require(rolDe[_transportista] == Rol.Transportista, "Transportista no registrado");
        require(rolDe[_aduana] == Rol.Aduana, "Aduana no registrada");
        require(rolDe[_distribuidor] == Rol.Distribuidor, "Distribuidor no registrado");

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
    function firmar(uint256 _id) external payable nonReentrant {
        Lote storage l = _lote(_id);
        require(l.estado == Estado.PendienteFirmas, "El lote no espera firmas");
        require(block.timestamp <= l.plazo, "Plazo de firmas vencido");
        uint8 i = _indiceEnCadena(l, msg.sender);
        _exigirRol(i);
        uint8 bit = uint8(1 << i);
        require(l.firmas & bit == 0, "Ya firmaste");
        if (i == DISTRIBUIDOR) {
            require(msg.value == l.precio, "Debes depositar el precio exacto");
        } else {
            require(msg.value == 0, "Solo el distribuidor deposita");
        }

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
    function entregarCustodia(uint256 _id) external nonReentrant {
        Lote storage l = _lote(_id);
        _exigirEnRuta(l);
        require(msg.sender == l.cadena[l.tramo], "No tienes la custodia");
        _exigirRol(l.tramo);
        require(!l.enTraspaso, "Traspaso ya ofrecido");

        l.enTraspaso = true;
        emit CustodiaOfrecida(_id, msg.sender, l.cadena[l.tramo + 1]);
    }

    /// @notice El siguiente de la cadena recibe la custodia ofrecida y el NFT del lote.
    ///         Cuando lo recibe el distribuidor, el lote queda entregado y se paga a la viña.
    function recibirCustodia(uint256 _id) external nonReentrant {
        Lote storage l = _lote(_id);
        _exigirEnRuta(l);
        uint8 siguiente = l.tramo + 1;
        require(msg.sender == l.cadena[siguiente], "No eres el siguiente custodio");
        _exigirRol(siguiente);
        require(l.enTraspaso, "Falta que el custodio entregue");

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
        require(rolDe[msg.sender] == Rol.Oraculo, "Solo el oraculo registra temperaturas");
        Lote storage l = _lote(_id);
        _exigirEnRuta(l);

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
            require(block.timestamp > l.plazo, "El plazo sigue vigente");
            l.estado = Estado.Cancelado;
            emit LoteCancelado(_id, "Firmas incompletas");
            if (l.firmas & (1 << DISTRIBUIDOR) != 0) {
                _pagar(l.cadena[DISTRIBUIDOR], l.precio);
            }
        } else if (l.estado == Estado.EnRuta) {
            require(block.timestamp > l.plazo, "El plazo sigue vigente");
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
            revert("El lote ya termino");
        }
    }

    /// @notice El distribuidor marca una botella como vendida. Una botella se vende
    ///         una sola vez: un serial clonado se detecta en la segunda venta.
    /// @param _prueba Prueba de Merkle del serial contra `raizBotellas`.
    function marcarVendida(uint256 _id, string calldata _serial, bytes32[] calldata _prueba) external nonReentrant {
        Lote storage l = _lote(_id);
        require(l.estado == Estado.Entregado, "El lote no fue entregado");
        require(msg.sender == l.cadena[DISTRIBUIDOR], "Solo el distribuidor del lote vende");
        _exigirRol(DISTRIBUIDOR);
        bytes32 hoja = _hoja(_serial);
        require(MerkleProof.verifyCalldata(_prueba, l.raizBotellas, hoja), "La botella no pertenece al lote");
        require(!_vendidas[_id][hoja], "Botella ya vendida");

        _vendidas[_id][hoja] = true;
        emit BotellaVendida(_id, hoja, _serial);
    }

    /// @notice Retira un pago que no se pudo entregar automáticamente.
    function retirar() external nonReentrant {
        uint256 monto = pendientes[msg.sender];
        require(monto > 0, "No tienes saldo pendiente");
        pendientes[msg.sender] = 0;
        emit Retiro(msg.sender, monto);
        (bool ok, ) = payable(msg.sender).call{value: monto}("");
        require(ok, "Transferencia fallida");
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

    /// @notice Dice si un hash coincide con el del certificado de origen del lote.
    function verificarCertificado(uint256 _id, bytes32 _hash) external view returns (bool) {
        return _lote(_id).hashCertificado == _hash;
    }

    // ─────────────────────── Funciones internas ───────────────────────

    /// @dev El NFT solo cambia de manos por custodia (`_mint` y `_transfer` pasan
    ///      `auth` en cero). `transferFrom` y `safeTransferFrom` pasan a quien llama, y revierten.
    function _update(address _to, uint256 _tokenId, address _auth) internal override returns (address) {
        require(_auth == address(0), "El lote solo cambia de manos por custodia");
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
        require(_codigoValido(bytes(_codigo)), "Codigo invalido");
        require(!_codigoUsado[keccak256(bytes(_codigo))], "Codigo ya usado");
        uint256 largoCepa = bytes(_cepa).length;
        require(largoCepa > 0 && largoCepa <= LARGO_MAX_CEPA, "Cepa invalida");
        require(_botellas > 0 && _botellas <= MAX_BOTELLAS, "Cantidad de botellas invalida");
        require(_embotellado > 0 && _embotellado <= block.timestamp, "Fecha de embotellado invalida");
        require(_hashCertificado != bytes32(0) && _raizBotellas != bytes32(0), "Hash vacio");
        require(_precio > 0, "Precio invalido");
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

    /// @dev Igual que StandardMerkleTree de @openzeppelin/merkle-tree con tipo `string`.
    ///      El doble hash impide hacer pasar un nodo interno del árbol por una hoja.
    function _hoja(string calldata _serial) private pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(_serial))));
    }

    function _lote(uint256 _id) private view returns (Lote storage) {
        require(_id > 0 && _id <= totalLotes, "Lote inexistente");
        return _lotes[_id];
    }

    function _exigirEnRuta(Lote storage _l) private view {
        require(_l.estado == Estado.EnRuta, "El lote no esta en ruta");
        require(block.timestamp <= _l.plazo, "Plazo de entrega vencido");
    }

    function _indiceEnCadena(Lote storage _l, address _cuenta) private view returns (uint8) {
        for (uint8 i = 0; i < 4; i++) {
            if (_l.cadena[i] == _cuenta) {
                return i;
            }
        }
        revert("No participas en este lote");
    }

    /// @dev Quien actúa en el puesto `_indice` de la cadena debe conservar ese rol:
    ///      un participante dado de baja (o con otro rol) ya no actúa en sus lotes.
    function _exigirRol(uint8 _indice) private view {
        require(rolDe[msg.sender] == Rol(_indice + 1), "Tu rol fue revocado");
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
