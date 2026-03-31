// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/tokens/UDINToken.sol";
import "../src/bank/BankContract.sol";
import "../src/investment/InvestmentPool.sol";

/**
 * @title DeployAll
 * @notice Deploys all Bank Udin contracts to Polygon Amoy testnet
 * @dev Deployment order: UDINToken → BankContract → InvestmentPool
 */
contract DeployAll is Script {
    UDINToken public udinToken;
    BankContract public bankContract;
    InvestmentPool public investmentPool;

    function run() external {
        // Load deployer private key
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy UDINToken
        udinToken = new UDINToken();
        console.log("UDINToken deployed at:", address(udinToken));

        // 2. Deploy BankContract (requires UDINToken address)
        bankContract = new BankContract(address(udinToken));
        console.log("BankContract deployed at:", address(bankContract));

        // 3. Deploy InvestmentPool (requires UDINToken and BankContract addresses)
        investmentPool = new InvestmentPool(address(udinToken), address(bankContract));
        console.log("InvestmentPool deployed at:", address(investmentPool));

        vm.stopBroadcast();

        // 4. Log deployment summary
        console.log("\n=== Deployment Summary ===");
        console.log("Network: Polygon Amoy Testnet");
        console.log("Deployer:", deployer);
        console.log("UDINToken:", address(udinToken));
        console.log("BankContract:", address(bankContract));
        console.log("InvestmentPool:", address(investmentPool));
    }
}
