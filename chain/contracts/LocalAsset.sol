// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {FHE} from "@fhevm/solidity/lib/FHE.sol";
contract LocalAsset is ERC7984,ZamaEthereumConfig {
    constructor() ERC7984("Local mock","LOCAL",""){ require(block.chainid==31337); }
    function mint(address to,uint64 n) external { _mint(to,FHE.asEuint64(n)); }
}
