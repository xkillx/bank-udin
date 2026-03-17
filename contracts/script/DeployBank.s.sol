// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/bank/BankContract.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title DeployBank
 * @notice Deployment script for BankContract
 */
contract DeployBank is Script {
    UDINToken public udinToken;
    BankContract public bank;

    function run() external {
        // Load private key from .env
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        // Start broadcast with deployer's private key
        vm.startBroadcast(deployerPrivateKey);

        // Deploy UDIN Token (if not already deployed)
        udinToken = new UDINToken();
        console.log("UDIN Token deployed at:", address(udinToken));

        // Deploy Bank Contract
        bank = new BankContract(address(udinToken));
        console.log("Bank Contract deployed at:", address(bank));

        // Fund bank with initial tokens for testing liquidity
        uint256 initialLiquidity = 100_000 * 10**18; // 100,000 UDIN
        udinToken.mint(address(bank), initialLiquidity);
        console.log("Bank funded with:", initialLiquidity / 10**18, "UDIN");

        // Log deployment details
        console.log("Deployer:", vm.addr(deployerPrivateKey));
        console.log("UDIN Token:", address(udinToken));
        console.log("Bank Contract:", address(bank));
        console.log("Daily Withdraw Limit:", bank.dailyWithdrawLimit() / 10**18, "UDIN");

        // Stop broadcast
        vm.stopBroadcast();
    }
}
