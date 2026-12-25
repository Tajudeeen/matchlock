// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE,euint64,externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {CoprocessorConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";

/// Constructor for read-only eth_call. No user balance or private input.
contract CompatibilityProbe {
    constructor(bool checkTransfer) {
        require(block.chainid == 97);
        FHE.setCoprocessor(CoprocessorConfig({
            ACLAddress:0x9Adac873Ae2f737AF011f0778305Cff0B220ac36,
            CoprocessorAddress:0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08,
            KMSVerifierAddress:0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB
        }));
        euint64 reserve=FHE.asEuint64(5000000);
        euint64 gifts=FHE.asEuint64(2000000);
        euint64 earned=FHE.min(gifts,reserve);
        euint64 due=FHE.add(gifts,earned);
        euint64 refund=FHE.sub(reserve,earned);
        FHE.allowThis(due);
        FHE.allow(refund,msg.sender);
        require(FHE.isAllowed(refund,msg.sender) && FHE.isAllowed(due,address(this)), "ACL");
        if(checkTransfer){
            IERC7984 asset=IERC7984(0xbD875FBC6048461f703691793049Da082CeF9e78);
            euint64 zero=FHE.asEuint64(0);
            FHE.allowTransient(zero,address(asset));
            euint64 actual=asset.confidentialTransfer(msg.sender,zero);
            require(FHE.isAllowed(actual,address(this)), "receipt ACL");
            FHE.allowThis(FHE.sub(due,actual));
        }
    }
}

/// Runs the same client proof check as deposit, without a token pull.
contract InputProofProbe {
    constructor(externalEuint64 input, bytes memory proof) {
        require(block.chainid == 97);
        FHE.setCoprocessor(CoprocessorConfig({
            ACLAddress:0x9Adac873Ae2f737AF011f0778305Cff0B220ac36,
            CoprocessorAddress:0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08,
            KMSVerifierAddress:0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB
        }));
        euint64 request=FHE.fromExternal(input,proof);
        FHE.allowThis(request);
        require(FHE.isAllowed(request,address(this)),"input ACL");
    }
}
