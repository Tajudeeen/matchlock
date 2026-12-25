// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ISetupMock {
    function mint(address, uint256) external;
    function balanceOf(address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
    function allowance(address, address) external view returns (uint256);
}

interface ISetupWrapper {
    function wrap(address, uint256) external returns (bytes32);
}

// Constructor for eth_call only. Never deploy or send funds to this probe.
contract TokenSetupProbe {
    constructor() {
        require(block.chainid == 97);
        ISetupMock token = ISetupMock(0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC);
        address wrapper = 0xbD875FBC6048461f703691793049Da082CeF9e78;
        token.mint(address(this), 10e6);
        require(token.balanceOf(address(this)) == 10e6);
        require(token.approve(wrapper, 10e6));
        require(ISetupWrapper(wrapper).wrap(address(this), 10e6) != bytes32(0));
        require(token.balanceOf(address(this)) == 0);
        require(token.allowance(address(this), wrapper) == 0);
    }
}
