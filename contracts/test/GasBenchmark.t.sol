// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/bank/BankContract.sol";
import "../src/investment/InvestmentPool.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title GasBenchmark
 * @notice Gas cost benchmarking for Bank Udin smart contracts
 */
contract GasBenchmark is Test {
    BankContract public bank;
    InvestmentPool public pool;
    UDINToken public token;

    address public owner;
    address public user1;
    address public user2;

    uint256 constant INITIAL_SUPPLY = 10_000 * 10**18;

    // Gas targets (adjust based on actual measurements)
    uint256 constant TARGET_DEPOSIT = 120_000;
    uint256 constant TARGET_WITHDRAW = 100_000;
    uint256 constant TARGET_STAKE = 150_000;
    uint256 constant TARGET_UNSTAKE = 100_000;
    uint256 constant TARGET_DISTRIBUTE_PROFIT = 150_000;
    uint256 constant TARGET_CLAIM_PROFIT = 80_000;
    uint256 constant TARGET_CLAIM_FAUCET = 100_000;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);

        // Deploy contracts
        token = new UDINToken();
        bank = new BankContract(address(token));
        pool = new InvestmentPool(address(token));

        // Fund users
        vm.prank(owner);
        token.mint(user1, INITIAL_SUPPLY);
        vm.prank(owner);
        token.mint(user2, INITIAL_SUPPLY);
    }

    // ===== BankContract Gas Benchmarks =====

    function test_Gas_Deposit() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.deposit(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Deposit Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_DEPOSIT, "Deposit uses too much gas");
    }

    function test_Gas_Deposit_FirstUser() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.deposit(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("First User Deposit Gas Used", gasUsed);
    }

    function test_Gas_Deposit_ExistingUser() public {
        uint256 amount1 = 50 * 10**18;
        uint256 amount2 = 100 * 10**18;

        // First deposit
        vm.prank(user1);
        token.approve(address(bank), amount1 + amount2);
        vm.prank(user1);
        bank.deposit(amount1);

        // Second deposit (existing user)
        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.deposit(amount2);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Existing User Deposit Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_DEPOSIT, "Deposit (existing user) uses too much gas");
    }

    function test_Gas_Withdraw() public {
        uint256 depositAmount = 200 * 10**18;
        uint256 withdrawAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.withdraw(withdrawAmount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Withdraw Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_WITHDRAW, "Withdraw uses too much gas");
    }

    function test_Gas_Withdraw_FirstOfDay() public {
        uint256 depositAmount = 500 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.withdraw(100 * 10**18);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("First of Day Withdraw Gas Used", gasUsed);
    }

    function test_Gas_Withdraw_NextDay() public {
        uint256 depositAmount = 500 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // First withdrawal
        vm.prank(user1);
        bank.withdraw(100 * 10**18);

        // Warp to next day
        vm.warp(block.timestamp + 1 days);

        // Second withdrawal (new day)
        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.withdraw(100 * 10**18);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Next Day Withdraw Gas Used", gasUsed);
    }

    function test_Gas_GetBalance() public {
        uint256 depositAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.getBalance(user1);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("GetBalance Gas Used (View)", gasUsed);
    }

    // ===== InvestmentPool Gas Benchmarks =====

    function test_Gas_Stake() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.stake(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Stake Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_STAKE, "Stake uses too much gas");
    }

    function test_Gas_Stake_FirstStaker() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.stake(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("First Staker Gas Used", gasUsed);
    }

    function test_Gas_Stake_ExistingStaker() public {
        uint256 amount1 = 50 * 10**18;
        uint256 amount2 = 100 * 10**18;

        // First stake
        vm.prank(user1);
        token.approve(address(pool), amount1 + amount2);
        vm.prank(user1);
        pool.stake(amount1);

        // Second stake (existing staker)
        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.stake(amount2);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Existing Staker Gas Used", gasUsed);
    }

    function test_Gas_Unstake() public {
        uint256 stakeAmount = 200 * 10**18;
        uint256 unstakeAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.unstake(unstakeAmount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Unstake Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_UNSTAKE, "Unstake uses too much gas");
    }

    function test_Gas_Unstake_Full() public {
        uint256 stakeAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.unstake(stakeAmount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Full Unstake Gas Used", gasUsed);
    }

    function test_Gas_DistributeProfit() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        token.approve(address(pool), profitAmount);

        vm.prank(owner);
        uint256 gasBefore = gasleft();
        pool.distributeProfit(profitAmount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Distribute Profit Gas Used (1 staker)", gasUsed);
        assertTrue(gasUsed < TARGET_DISTRIBUTE_PROFIT, "DistributeProfit uses too much gas");
    }

    function test_Gas_DistributeProfit_MultipleStakers() public {
        uint256 stake1 = 500 * 10**18;
        uint256 stake2 = 500 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Two users stake
        vm.prank(user1);
        token.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        vm.prank(user2);
        token.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        vm.prank(owner);
        token.approve(address(pool), profitAmount);

        vm.prank(owner);
        uint256 gasBefore = gasleft();
        pool.distributeProfit(profitAmount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Distribute Profit Gas Used (2 stakers)", gasUsed);
    }

    function test_Gas_ClaimProfit() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        token.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.claimProfit();
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Claim Profit Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_CLAIM_PROFIT, "ClaimProfit uses too much gas");
    }

    function test_Gas_GetStakeInfo() public {
        uint256 stakeAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.getStakeInfo(user1);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("GetStakeInfo Gas Used (View)", gasUsed);
    }

    // ===== UDINToken Gas Benchmarks =====

    function test_Gas_ClaimFaucet() public {
        vm.prank(user1);
        uint256 gasBefore = gasleft();
        token.claimFaucet();
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Claim Faucet Gas Used", gasUsed);
        assertTrue(gasUsed < TARGET_CLAIM_FAUCET, "ClaimFaucet uses too much gas");
    }

    function test_Gas_Transfer() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        token.transfer(user2, amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Transfer Gas Used", gasUsed);
    }

    function test_Gas_Approve() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        token.approve(address(bank), amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Approve Gas Used", gasUsed);
    }

    function test_Gas_Mint() public {
        uint256 amount = 100 * 10**18;

        vm.prank(owner);
        uint256 gasBefore = gasleft();
        token.mint(user1, amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Mint Gas Used", gasUsed);
    }

    // ===== Deployment Gas Benchmarks =====

    function test_Gas_Deploy_UDINToken() public {
        uint256 gasBefore = gasleft();
        UDINToken newToken = new UDINToken();
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Deploy UDINToken Gas Used", gasUsed);
    }

    function test_Gas_Deploy_BankContract() public {
        UDINToken newToken = new UDINToken();

        uint256 gasBefore = gasleft();
        BankContract newBank = new BankContract(address(newToken));
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Deploy BankContract Gas Used", gasUsed);
    }

    function test_Gas_Deploy_InvestmentPool() public {
        UDINToken newToken = new UDINToken();

        uint256 gasBefore = gasleft();
        InvestmentPool newPool = new InvestmentPool(address(newToken));
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Deploy InvestmentPool Gas Used", gasUsed);
    }

    // ===== Batch Operation Benchmarks =====

    function test_Gas_MultipleDeposits() public {
        uint256 depositAmount = 100 * 10**18;
        uint256 numDeposits = 10;

        vm.prank(user1);
        token.approve(address(bank), depositAmount * numDeposits);

        uint256 gasBefore = gasleft();
        for (uint256 i = 0; i < numDeposits; i++) {
            vm.prank(user1);
            bank.deposit(depositAmount);
        }
        uint256 gasAfter = gasleft();

        uint256 totalGasUsed = gasBefore - gasAfter;
        uint256 avgGasPerDeposit = totalGasUsed / numDeposits;

        emit log_named_uint("Total Gas for 10 Deposits", totalGasUsed);
        emit log_named_uint("Average Gas per Deposit", avgGasPerDeposit);
    }

    function test_Gas_MultipleStakes() public {
        uint256 stakeAmount = 10 * 10**18;
        uint256 numStakes = 10;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount * numStakes);

        uint256 gasBefore = gasleft();
        for (uint256 i = 0; i < numStakes; i++) {
            vm.prank(user1);
            pool.stake(stakeAmount);
        }
        uint256 gasAfter = gasleft();

        uint256 totalGasUsed = gasBefore - gasAfter;
        uint256 avgGasPerStake = totalGasUsed / numStakes;

        emit log_named_uint("Total Gas for 10 Stakes", totalGasUsed);
        emit log_named_uint("Average Gas per Stake", avgGasPerStake);
    }

    // ===== Complex Scenario Benchmarks =====

    function test_Gas_FullBankCycle() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(bank), amount * 2);

        uint256 gasBefore = gasleft();

        // Deposit
        vm.prank(user1);
        bank.deposit(amount);

        // Withdraw half
        vm.prank(user1);
        bank.withdraw(amount / 2);

        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Full Bank Cycle Gas Used", gasUsed);
    }

    function test_Gas_FullPoolCycle() public {
        uint256 stakeAmount = 100 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);

        uint256 gasBefore = gasleft();

        // Stake
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Unstake
        vm.prank(user1);
        pool.unstake(stakeAmount);

        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Full Pool Cycle Gas Used", gasUsed);
    }

    function test_Gas_ProfitCycle() public {
        uint256 stakeAmount = 100 * 10**18;
        uint256 profitAmount = 50 * 10**18;

        vm.prank(user1);
        token.approve(address(pool), stakeAmount);

        // Stake
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        token.approve(address(pool), profitAmount);

        uint256 gasBefore = gasleft();

        // Distribute profit
        pool.distributeProfit(profitAmount);

        // Claim profit
        vm.prank(user1);
        pool.claimProfit();

        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        emit log_named_uint("Profit Cycle Gas Used", gasUsed);
    }
}
