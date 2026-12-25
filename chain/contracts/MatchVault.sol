// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE,euint64,externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaConfig,CoprocessorConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// Single-round pilot. Participants are public. No plaintext amount events.
contract MatchVault is ReentrancyGuard {
    IERC7984 public immutable asset;
    address public immutable sponsor;
    address public immutable beneficiary;
    uint64 public immutable start;
    uint64 public immutable end;
    mapping(address=>bool) public eligible;
    mapping(address=>uint256) public next;
    mapping(address=>mapping(uint256=>euint64)) public receipt;
    euint64 private gifts;
    euint64 public reserve;
    euint64 public due;
    euint64 public unused;
    bool public finalized;
    event Credited(address indexed sender,uint256 indexed nonce);
    event Frozen();
    event ClaimAttempt(address indexed recipient);

    constructor(address token,address recipient,address[] memory donors,uint64 opens,uint64 closes){
        if (block.chainid==97) {
            require(token==0xbD875FBC6048461f703691793049Da082CeF9e78,"wrong asset");
            FHE.setCoprocessor(CoprocessorConfig({
                ACLAddress:0x9Adac873Ae2f737AF011f0778305Cff0B220ac36,
                CoprocessorAddress:0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08,
                KMSVerifierAddress:0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB
            }));
        } else {
            require(block.chainid==31337,"test only");
            FHE.setCoprocessor(ZamaConfig.getEthereumCoprocessorConfig());
        }
        require(token.code.length>0 && IERC7984(token).decimals()==6,"asset");
        require(opens>block.timestamp && opens<closes,"dates");
        require(recipient!=address(0)&&recipient!=msg.sender&&recipient!=address(this)&&recipient!=token,"recipient");
        require(donors.length>0 && donors.length<=50,"size");
        for(uint i; i<donors.length; ++i){
            address d=donors[i];
            require(d!=address(0)&&d!=address(this)&&d!=token&&d!=recipient&&d!=msg.sender&&!eligible[d],"roster");
            eligible[d]=true;
        }
        asset=IERC7984(token); sponsor=msg.sender; beneficiary=recipient; start=opens; end=closes;
    }

    function deposit(externalEuint64 input,bytes calldata proof,uint256 nonce) external nonReentrant {
        bool funding=msg.sender==sponsor;
        require(funding ? block.timestamp<start :
          eligible[msg.sender] && block.timestamp>=start && block.timestamp<end,"role or time");
        require(nonce==next[msg.sender]++,"replayed");
        euint64 request=FHE.fromExternal(input,proof);
        FHE.allowTransient(request,address(asset));
        // Only actual movements count. Same fixed token and no outflows until close:
        // D+S cannot exceed its uint64 circulating supply.
        euint64 actual=asset.confidentialTransferFrom(msg.sender,address(this),request);
        FHE.allowThis(actual);
        FHE.allow(actual,msg.sender);
        receipt[msg.sender][nonce]=actual;
        if(funding){
            reserve=FHE.add(reserve,actual);
            FHE.allowThis(reserve);
            FHE.allow(reserve,sponsor);
        } else {
            gifts=FHE.add(gifts,actual);
            FHE.allowThis(gifts);
        }
        emit Credited(msg.sender,nonce);
    }

    function finalize() external nonReentrant {
        require(block.timestamp>=end && !finalized,"not closable");
        finalized=true;
        euint64 matched=FHE.min(gifts,reserve);
        due=FHE.add(gifts,matched);
        unused=FHE.sub(reserve,matched);
        FHE.allowThis(due); FHE.allowThis(unused);
        FHE.allow(due,beneficiary); FHE.allow(unused,sponsor);
        emit Frozen();
    }

    function claim(bool refund) external nonReentrant {
        require(finalized,"open");
        address to=refund?sponsor:beneficiary;
        euint64 remaining=refund?unused:due;
        FHE.allowTransient(remaining,address(asset));
        euint64 moved=asset.confidentialTransfer(to,remaining);
        euint64 rest=FHE.sub(remaining,moved);
        FHE.allowThis(rest); FHE.allow(rest,to);
        if(refund) unused=rest; else due=rest;
        emit ClaimAttempt(to);
    }
}
