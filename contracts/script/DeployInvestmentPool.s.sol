// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/tokens/UDINToken.sol";
import "../src/investment/InvestmentPool.sol";

/**
 * @title DeployInvestmentPool
 * @notice Deployment script for InvestmentPool contract
 * @dev Deploys UDINToken and InvestmentPool contracts
 *
 * Usage:
 *   forge script script/DeployInvestmentPool.s.sol:DeployInvestmentPool --rpc-url <RPC_URL> --broadcast --verify
 *
 * Example for Polygon Amoy:
 *   forge script script/DeployInvestmentPool.s.sol:DeployInvestmentPool \
 *     --rpc-url https://rpc-amoy.polygon.technology \
 *     --broadcast \
 *     --verify \
 *     --etherscan-api-key $POLYGONSCAN_API_KEY
 */
contract DeployInvestmentPool is Script {
    UDINToken public udinToken;
    InvestmentPool public investmentPool;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy UDIN Token (if not already deployed)
        // Note: If UDIN is already deployed, you can skip this and use the existing address
        console.log("Deploying UDIN Token...");
        udinToken = new UDINToken();
        console.log("UDIN Token deployed at:", address(udinToken));

        // Deploy Investment Pool
        console.log("Deploying Investment Pool...");
        investmentPool = new InvestmentPool(address(udinToken));
        console.log("Investment Pool deployed at:", address(investmentPool));

        // Fund Investment Pool with initial UDIN for profit distribution (optional)
        // Owner will need to approve and transfer tokens when distributing profits
        uint256 initialFund = 10_000 * 10**18; // 10,000 UDIN for testing
        console.log("Funding Investment Pool with initial UDIN...");
        udinToken.mint(deployer, initialFund);

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n=== Deployment Summary ===");
        console.log("Network:", vm.toString(block.chainid));
        console.log("Deployer:", deployer);
        console.log("UDIN Token:", address(udinToken));
        console.log("Investment Pool:", address(investmentPool));
        console.log("=========================\n");

        // Save deployment addresses to file
        _saveDeployment(address(udinToken), address(investmentPool));
    }

    function _saveDeployment(address _udinToken, address _pool) internal {
        // Log deployment info to console
        console.log("\n=== Deployment Details ===");
        console.log("UDIN Token:", _udinToken);
        console.log("Investment Pool:", _pool);
        console.log("\n=== Verification Commands ===");
        console.log("forge verify-contract", _udinToken, "src/tokens/UDINToken.sol:UDINToken --chain-id 80002 --watch");
        console.log("forge verify-contract", _pool, "src/investment/InvestmentPool.sol:InvestmentPool --chain-id 80002 --watch");
        console.log("===========================\n");
    }
}

/**
 * @title DeployInvestmentPoolExistingToken
 * @notice Deployment script for InvestmentPool with existing UDIN token
 * @dev Use this when UDIN token is already deployed
 *
 * Usage:
 *   forge script script/DeployInvestmentPool.s.sol:DeployInvestmentPoolExistingToken \
 *     --rpc-url <RPC_URL> \
 *     --broadcast \
 *     --udin-token <UDIN_TOKEN_ADDRESS>
 */
contract DeployInvestmentPoolExistingToken is Script {
    InvestmentPool public investmentPool;

    UDINToken public udinToken;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address existingUdinToken = vm.envAddress("UDIN_TOKEN_ADDRESS");

        vm.startBroadcast(deployerPrivateKey);

        // Get reference to existing UDIN token
        udinToken = UDINToken(existingUdinToken);
        console.log("Using existing UDIN Token at:", address(udinToken));

        // Deploy Investment Pool
        console.log("Deploying Investment Pool...");
        investmentPool = new InvestmentPool(address(udinToken));
        console.log("Investment Pool deployed at:", address(investmentPool));

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n=== Deployment Summary ===");
        console.log("Network:", vm.toString(block.chainid));
        console.log("UDIN Token:", address(udinToken));
        console.log("Investment Pool:", address(investmentPool));
        console.log("=========================\n");
    }
}
