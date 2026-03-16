// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title DeployUDIN
 * @notice Deployment script for UDINToken contract
 */
contract DeployUDIN is Script {
    UDINToken public udinToken;

    function run() external {
        // Load private key from .env
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        // Start broadcast with deployer's private key
        vm.startBroadcast(deployerPrivateKey);

        // Deploy UDIN Token
        udinToken = new UDINToken();

        // Log deployment details
        console.log("UDIN Token deployed at:", address(udinToken));
        console.log("Deployer:", vm.addr(deployerPrivateKey));

        // Stop broadcast
        vm.stopBroadcast();
    }
}
