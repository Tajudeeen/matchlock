// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE,euint64,externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {CoprocessorConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";

import {ISetupMock, ISetupWrapper} from "./TokenSetupProbe.sol";

/// Constructor for read-only eth_call. No user balance or private input.
contract CapProbe {
    constructor() {
        require(block.chainid == 97);
        FHE.setCoprocessor(CoprocessorConfig({
            ACLAddress:0x9Adac873Ae2f737AF011f0778305Cff0B220ac36,
            CoprocessorAddress:0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08,
            KMSVerifierAddress:0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB
        }));
        ISetupMock token = ISetupMock(0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC);
        address wrapper = 0xbD875FBC6048461f703691793049Da082CeF9e78;
        token.mint(address(this), 7e6);
        require(token.approve(wrapper, 7e6));
        require(ISetupWrapper(wrapper).wrap(address(this), 7e6) != bytes32(0));
        require(token.balanceOf(address(this)) == 0);

        // Synthetic public constants. This tests host acceptance only.
        euint64 reserve = FHE.asEuint64(2000000);
        euint64 gifts = FHE.asEuint64(5000000);
        euint64 matched = FHE.min(gifts, reserve);
        euint64 due = FHE.add(gifts, matched);
        euint64 unused = FHE.sub(reserve, matched);
        for (uint i = 0; i < 2; i++) {
            FHE.allowTransient(due, wrapper);
            euint64 moved = IERC7984(wrapper).confidentialTransfer(msg.sender, due);
            require(FHE.isAllowed(moved, address(this)));
            due = FHE.sub(due, moved);
        }
        FHE.allowTransient(unused, wrapper);
        euint64 refund = IERC7984(wrapper).confidentialTransfer(address(0x1234), unused);
        require(FHE.isAllowed(refund, address(this)));
    }
}
