// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @dev Solo para pruebas: un participante que es un contrato y se porta mal al
///      recibir Ether. Sirve para comprobar que WineChain no se bloquea ni se deja
///      reentrar. Actúa en el contrato con `ejecutar`, que reenvía la llamada.
contract ReceptorMalicioso {
    enum Modo { Acepta, Rechaza, ConsumeGas, Reentra }

    address public immutable wineChain;

    // Todo en un mismo slot, para que receive() gaste poco gas.
    Modo public modo;
    uint64 public intentosReentrada;
    bool public reentradaExitosa;

    constructor(address _wineChain) {
        wineChain = _wineChain;
    }

    function setModo(Modo _modo) external {
        modo = _modo;
    }

    /// @dev Llama a WineChain como si fuera este contrato y propaga el revert.
    function ejecutar(bytes calldata _datos) external payable returns (bytes memory) {
        (bool ok, bytes memory respuesta) = wineChain.call{value: msg.value}(_datos);
        if (!ok) {
            assembly {
                revert(add(respuesta, 32), mload(respuesta))
            }
        }
        return respuesta;
    }

    receive() external payable {
        if (modo == Modo.Rechaza) {
            revert("No acepto Ether");
        }
        if (modo == Modo.ConsumeGas) {
            while (true) {}
        }
        if (modo == Modo.Reentra) {
            (bool ok, ) = wineChain.call(abi.encodeWithSignature("retirar()"));
            reentradaExitosa = ok;
            intentosReentrada += 1;
        }
    }
}
