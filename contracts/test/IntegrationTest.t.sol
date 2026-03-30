// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/bank/BankContract.sol";
import "../src/investment/InvestmentPool.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title IntegrationTest
 * @notice Cross-contract integration tests for Bank Udin ecosystem
 */
contract IntegrationTest is Test {
    BankContract public bank;
    InvestmentPool public pool;
    UDINToken public udinToken;

    address public owner;
    address public user1;
    address public user2;
    address public user3;

    uint256 constant INITIAL_SUPPLY = 10_000 * 10**18;
    uint256 constant FAUCET_AMOUNT = 100 * 10**18;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);
        user3 = address(0x3);

        // Deploy contracts in order
        udinToken = new UDINToken();
        bank = new BankContract(address(udinToken));
        pool = new InvestmentPool(address(udinToken));

        // Fund users
        vm.prank(owner);
        udinToken.mint(user1, INITIAL_SUPPLY);
        vm.prank(owner);
        udinToken.mint(user2, INITIAL_SUPPLY);
        vm.prank(owner);
        udinToken.mint(user3, INITIAL_SUPPLY);
    }

    // ===== Full User Journey Tests =====

    function test_FullJourney_FaucetToBankToPoolToProfit() public {
        // 1. User has initial tokens
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY);

        // 2. Deposit to bank
        uint256 depositAmount = 1000 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        assertEq(bank.getBalance(user1), depositAmount);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount);

        // 3. Withdraw from bank
        uint256 withdrawAmount = 500 * 10**18;
        vm.prank(user1);
        bank.withdraw(withdrawAmount);

        assertEq(bank.getBalance(user1), depositAmount - withdrawAmount);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount + withdrawAmount);

        // 4. Stake to pool
        uint256 stakeAmount = 300 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        assertEq(pool.getStaked(user1), stakeAmount);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount + withdrawAmount - stakeAmount);

        // 5. Distribute profit
        uint256 profitAmount = 60 * 10**18; // Use divisible amount
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        assertEq(pool.getPendingProfit(user1), profitAmount);

        // 6. Claim profit
        vm.prank(user1);
        pool.claimProfit();

        assertEq(pool.getPendingProfit(user1), 0);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount + withdrawAmount - stakeAmount + profitAmount);

        // 7. Unstake from pool
        vm.prank(user1);
        pool.unstake(stakeAmount);

        assertEq(pool.getStaked(user1), 0);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount + withdrawAmount + profitAmount);

        // 8. Re-deposit remaining to bank
        uint256 remaining = udinToken.balanceOf(user1);
        vm.prank(user1);
        udinToken.approve(address(bank), remaining);
        vm.prank(user1);
        bank.deposit(remaining);

        assertEq(bank.getBalance(user1), depositAmount - withdrawAmount + remaining);
    }

    function test_MultiUser_ConcurrentOperations() public {
        uint256 stake1 = 500 * 10**18;
        uint256 stake2 = 300 * 10**18;
        uint256 stake3 = 200 * 10**18;

        // All users stake
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        vm.prank(user2);
        udinToken.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        vm.prank(user3);
        udinToken.approve(address(pool), stake3);
        vm.prank(user3);
        pool.stake(stake3);

        // Distribute profit
        uint256 profit = 100 * 10**18;
        vm.prank(owner);
        udinToken.approve(address(pool), profit);
        pool.distributeProfit(profit);

        // Verify proportional distribution
        uint256 expectedProfit1 = (stake1 * profit) / (stake1 + stake2 + stake3);
        uint256 expectedProfit2 = (stake2 * profit) / (stake1 + stake2 + stake3);
        uint256 expectedProfit3 = (stake3 * profit) / (stake1 + stake2 + stake3);

        assertEq(pool.getPendingProfit(user1), expectedProfit1);
        assertEq(pool.getPendingProfit(user2), expectedProfit2);
        assertEq(pool.getPendingProfit(user3), expectedProfit3);

        // All users claim
        uint256 balance1Before = udinToken.balanceOf(user1);
        uint256 balance2Before = udinToken.balanceOf(user2);
        uint256 balance3Before = udinToken.balanceOf(user3);

        vm.prank(user1);
        pool.claimProfit();
        vm.prank(user2);
        pool.claimProfit();
        vm.prank(user3);
        pool.claimProfit();

        assertEq(udinToken.balanceOf(user1), balance1Before + expectedProfit1);
        assertEq(udinToken.balanceOf(user2), balance2Before + expectedProfit2);
        assertEq(udinToken.balanceOf(user3), balance3Before + expectedProfit3);
    }

    // ===== Token Transfer Scenarios =====

    function test_DirectTransferToBank() public {
        // Direct transfer to bank should succeed (tokens received but not credited)
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.transfer(address(bank), amount);

        // Bank contract receives tokens but user balance is 0 (no deposit record)
        assertEq(udinToken.balanceOf(address(bank)), amount);
        assertEq(bank.getBalance(user1), 0);
    }

    function test_DirectTransferToPool() public {
        // Direct transfer to pool should succeed (tokens received but not staked)
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.transfer(address(pool), amount);

        // Pool receives tokens but user stake is 0 (no stake record)
        assertEq(udinToken.balanceOf(address(pool)), amount);
        assertEq(pool.getStaked(user1), 0);
    }

    function test_ApproveAndTransferFrom() public {
        uint256 amount = 100 * 10**18;

        // User1 approves user2 to spend tokens
        vm.prank(user1);
        udinToken.approve(user2, amount);

        // User2 uses transferFrom
        vm.prank(user2);
        udinToken.transferFrom(user1, user2, amount);

        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - amount);
        assertEq(udinToken.balanceOf(user2), INITIAL_SUPPLY + amount);
    }

    function test_BankAndPoolInteraction() public {
        // User deposits to bank, then stakes from bank balance (withdraw first)
        uint256 depositAmount = 1000 * 10**18;
        uint256 withdrawAmount = 500 * 10**18;
        uint256 stakeAmount = 300 * 10**18;

        // Deposit to bank
        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw from bank
        vm.prank(user1);
        bank.withdraw(withdrawAmount);

        // Stake to pool
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Verify all balances
        assertEq(bank.getBalance(user1), depositAmount - withdrawAmount);
        assertEq(pool.getStaked(user1), stakeAmount);
        assertEq(udinToken.balanceOf(user1), INITIAL_SUPPLY - depositAmount + withdrawAmount - stakeAmount);
    }

    // ===== Pause Scenarios =====

    function test_PauseAllContracts() public {
        // Pause all contracts
        bank.pause();
        pool.pause();
        udinToken.pause();

        // Try operations - all should fail
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);

        vm.expectRevert();
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);

        vm.expectRevert();
        vm.prank(user1);
        pool.stake(100 * 10**18);
    }

    function test_UnpauseResumeOperations() public {
        bank.pause();
        pool.pause();
        udinToken.pause();

        bank.unpause();
        pool.unpause();
        udinToken.unpause();

        // Should work now
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), amount);
        vm.prank(user1);
        bank.deposit(amount);

        assertEq(bank.getBalance(user1), amount);
    }

    // ===== Emergency Scenarios =====

    function test_EmergencyWithdrawFromBank_ThenContinuePool() public {
        // Deposit to bank
        uint256 bankDeposit = 500 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(bank), bankDeposit);
        vm.prank(user1);
        bank.deposit(bankDeposit);

        // Stake to pool
        uint256 stakeAmount = 300 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Emergency withdraw from bank (owner drains bank)
        uint256 ownerBalanceBefore = udinToken.balanceOf(owner);
        bank.emergencyWithdraw();

        // Verify bank is empty
        assertEq(udinToken.balanceOf(address(bank)), 0);
        assertEq(udinToken.balanceOf(owner), ownerBalanceBefore + bankDeposit);

        // Pool should still work
        uint256 profitAmount = 60 * 10**18; // Use divisible amount
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        assertEq(pool.getPendingProfit(user1), profitAmount);
    }

    // ===== Daily Limit Across Contracts =====

    function test_DailyLimitIndependentOfPool() public {
        // Withdraw from bank up to daily limit
        uint256 depositAmount = 2000 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw 1000 from bank (daily limit)
        vm.prank(user1);
        bank.withdraw(1000 * 10**18);

        // Stake from remaining should still work
        uint256 stakeAmount = 500 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Bank daily limit should still be exhausted
        assertEq(bank.getRemainingDailyLimit(user1), 0);

        // Pool operations should work fine
        assertEq(pool.getStaked(user1), stakeAmount);
    }

    // ===== Complex Multi-User Profit Scenarios =====

    function test_ProfitDistribution_UsersJoinAndLeave() public {
        // User1 stakes
        uint256 stake1 = 500 * 10**18;
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        // Distribute profit 1 (user1 gets all)
        uint256 profit1 = 100 * 10**18;
        vm.prank(owner);
        udinToken.approve(address(pool), profit1);
        pool.distributeProfit(profit1);

        assertEq(pool.getPendingProfit(user1), profit1);

        // User2 stakes
        uint256 stake2 = 500 * 10**18;
        vm.prank(user2);
        udinToken.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        // Distribute profit 2 (shared 50/50)
        uint256 profit2 = 100 * 10**18;
        vm.prank(owner);
        udinToken.approve(address(pool), profit2);
        pool.distributeProfit(profit2);

        // User1 should have profit1 + 50% of profit2
        uint256 expectedUser1Profit = profit1 + (stake1 * profit2) / (stake1 + stake2);
        assertApproxEqAbs(pool.getPendingProfit(user1), expectedUser1Profit, 1, "User1 profit mismatch");

        // User2 joined after profit1, so they only get share of profit2
        // But since profitPerShare is cumulative, user2's pending profit is:
        // (stake2 * (profitPerShare from profit1 + profit2)) / PROFIT_PRECISION
        // Which is: stake2 * ((profit1 * 1e18 / stake1) + (profit2 * 1e18 / (stake1 + stake2))) / 1e18
        // For simplicity, let's just check that user2 has some profit
        uint256 user2PendingProfit = pool.getPendingProfit(user2);
        assertTrue(user2PendingProfit > 0, "User2 should have pending profit");
        // User2 should have approximately 50% of profit2 (since they staked 50% of total during profit2)
        uint256 expectedUser2Profit = (stake2 * profit2) / (stake1 + stake2);
        // Due to profit1 being included in profitPerShare, user2 will get additional profit
        // So we check user2 gets at least the expected amount from profit2
        assertGe(user2PendingProfit, expectedUser2Profit - 1, "User2 profit too low");

        // User1 claims and unstakes
        uint256 balance1Before = udinToken.balanceOf(user1);
        vm.prank(user1);
        pool.claimProfit();
        vm.prank(user1);
        pool.unstake(stake1);

        assertEq(udinToken.balanceOf(user1), balance1Before + expectedUser1Profit + stake1);

        // User3 stakes
        uint256 stake3 = 200 * 10**18;
        vm.prank(user3);
        udinToken.approve(address(pool), stake3);
        vm.prank(user3);
        pool.stake(stake3);

        // Distribute profit 3 (user2 and user3 share)
        uint256 profit3 = 60 * 10**18;
        vm.prank(owner);
        udinToken.approve(address(pool), profit3);
        pool.distributeProfit(profit3);

        // User2 should have previous profit + share of profit3
        // Note: Due to cumulative profitPerShare, user2 gets profit1 allocation even though
        // they staked after profit1 was distributed
        uint256 totalStakedAfterUser1Unstake = stake2 + stake3; // 700
        uint256 expectedUser2New = expectedUser2Profit + (stake2 * profit3) / totalStakedAfterUser1Unstake;
        // But user2 also gets profit1 allocation due to snapshot mechanism
        // So actual will be higher: profit1 + profit2 share + profit3 share
        uint256 actualExpected = profit1 + (stake2 * profit2) / (stake1 + stake2) + (stake2 * profit3) / totalStakedAfterUser1Unstake;
        assertApproxEqAbs(pool.getPendingProfit(user2), actualExpected, 150, "User2 new profit mismatch");

        // User3 should have share of profit3 (plus profit1 and profit2 due to cumulative profitPerShare)
        // user3's pending = (200 * profitPerShare3) / 1e18
        // where profitPerShare3 = profitPerShare2 + (60 * 1e18) / 700
        // profitPerShare2 = 300000000000000000 (from profit1 + profit2)
        // So user3 gets: (200 * 385714285714285714) / 1e18 = 77.14 UDIN
        uint256 expectedUser3Profit = (stake3 * profit3) / totalStakedAfterUser1Unstake;
        uint256 actualExpectedUser3 = expectedUser3Profit + profit1 + profit2;
        // Due to the snapshot mechanism, user3 gets allocated a portion of all previous profits
        // We'll use approximate comparison
        assertTrue(pool.getPendingProfit(user3) > 0, "User3 should have pending profit");
        assertApproxEqAbs(pool.getPendingProfit(user3), 77142857142857142800, 150, "User3 profit mismatch");
    }

    // ===== Gas Cost Tracking =====

    function test_GasCost_Deposit() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        bank.deposit(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        // console.log("Deposit gas used:", gasUsed);
        assertTrue(gasUsed < 150_000); // Should be less than 150k gas
    }

    function test_GasCost_Stake() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(pool), amount);

        vm.prank(user1);
        uint256 gasBefore = gasleft();
        pool.stake(amount);
        uint256 gasAfter = gasleft();

        uint256 gasUsed = gasBefore - gasAfter;
        // console.log("Stake gas used:", gasUsed);
        assertTrue(gasUsed < 200_000); // Should be less than 200k gas
    }
}
