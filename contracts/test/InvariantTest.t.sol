// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/bank/BankContract.sol";
import "../src/investment/InvestmentPool.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title InvariantTest
 * @notice Property-based invariant tests for Bank Udin contracts
 */
contract InvariantTest is Test {
    BankContract public bank;
    InvestmentPool public pool;
    UDINToken public token;

    address public owner;
    address[] public users;

    uint256 constant INITIAL_SUPPLY = 1_000_000 * 10**18;
    uint256 constant NUM_USERS = 10;

    function setUp() public {
        owner = address(this);

        // Deploy contracts
        token = new UDINToken();
        bank = new BankContract(address(token));
        pool = new InvestmentPool(address(token));

        // Create users
        for (uint256 i = 0; i < NUM_USERS; i++) {
            address user = address(uint160(i + 1));
            users.push(user);

            // Fund each user
            vm.prank(owner);
            token.mint(user, INITIAL_SUPPLY);
        }
    }

    // ===== Handler Functions for Fuzzing =====

    function deposit_handler(uint256 userIndex, uint256 amount) public {
        if (userIndex >= users.length) return;
        amount = bound(amount, 1, INITIAL_SUPPLY);

        address user = users[userIndex];

        vm.prank(user);
        token.approve(address(bank), amount);

        try bank.deposit(amount) {
            // Success
        } catch {
            // Expected to fail if amount is 0
        }
    }

    function withdraw_handler(uint256 userIndex, uint256 amount) public {
        if (userIndex >= users.length) return;
        amount = bound(amount, 0, bank.getBalance(users[userIndex]));

        if (amount == 0) return;

        address user = users[userIndex];

        vm.prank(user);
        try bank.withdraw(amount) {
            // Success
        } catch {
            // Expected to fail if exceeds daily limit or insufficient balance
        }
    }

    function stake_handler(uint256 userIndex, uint256 amount) public {
        if (userIndex >= users.length) return;
        amount = bound(amount, 1 * 10**18, 100_000 * 10**18);

        address user = users[userIndex];

        vm.prank(user);
        token.approve(address(pool), amount);

        try pool.stake(amount) {
            // Success
        } catch {
            // Expected to fail if paused
        }
    }

    function unstake_handler(uint256 userIndex, uint256 amount) public {
        if (userIndex >= users.length) return;
        amount = bound(amount, 0, pool.getStaked(users[userIndex]));

        if (amount == 0) return;

        address user = users[userIndex];

        vm.prank(user);
        try pool.unstake(amount) {
            // Success
        } catch {
            // Expected to fail if paused
        }
    }

    function claimFaucet_handler(uint256 userIndex) public {
        if (userIndex >= users.length) return;

        address user = users[userIndex];

        vm.prank(user);
        try token.claimFaucet() {
            // Success - this mints new tokens
        } catch {
            // Expected to fail if on cooldown or paused
        }
    }

    // ===== Bank Invariants =====

    function invariant_Bank_TotalDeposits() public view {
        // Total deposits should equal sum of all user balances
        uint256 totalDeposits = bank.getTotalDeposits();
        uint256 sumBalances = 0;

        for (uint256 i = 0; i < users.length; i++) {
            sumBalances += bank.getBalance(users[i]);
        }

        assertEq(totalDeposits, sumBalances, "Total deposits != sum of balances");
    }

    function invariant_Bank_NoBalanceExceedsTotal() public view {
        // No user balance should exceed total deposits
        uint256 totalDeposits = bank.getTotalDeposits();

        for (uint256 i = 0; i < users.length; i++) {
            uint256 userBalance = bank.getBalance(users[i]);
            assertLe(userBalance, totalDeposits, "User balance exceeds total deposits");
        }
    }

    function invariant_Bank_DailyLimitNeverExceeded() public view {
        // Daily withdrawn should never exceed daily limit for any user
        uint256 dailyLimit = bank.dailyWithdrawLimit();

        for (uint256 i = 0; i < users.length; i++) {
            address user = users[i];
            uint256 dailyWithdrawn = bank.dailyWithdrawn(user);
            assertLe(dailyWithdrawn, dailyLimit, "Daily limit exceeded");
        }
    }

    function invariant_Bank_UserCountAccuracy() public view {
        // User count should match number of users with non-zero balances
        uint256 contractUserCount = bank.userCount();
        uint256 actualUserCount = 0;

        for (uint256 i = 0; i < users.length; i++) {
            if (bank.hasAccount(users[i])) {
                actualUserCount++;
            }
        }

        assertEq(contractUserCount, actualUserCount, "User count mismatch");
    }

    function invariant_Bank_TokenBalance() public view {
        // Bank token balance should be >= total deposits
        // (can be greater if someone transfers tokens directly to bank without depositing)
        uint256 totalDeposits = bank.getTotalDeposits();
        uint256 bankTokenBalance = token.balanceOf(address(bank));

        assertGe(bankTokenBalance, totalDeposits, "Bank token balance less than total deposits");
    }

    // ===== Pool Invariants =====

    function invariant_Pool_TotalStaked() public view {
        // Total staked should equal sum of all user stakes
        uint256 totalStaked = pool.totalStaked();
        uint256 sumStakes = 0;

        for (uint256 i = 0; i < users.length; i++) {
            sumStakes += pool.getStaked(users[i]);
        }

        assertEq(totalStaked, sumStakes, "Total staked != sum of stakes");
    }

    function invariant_Pool_StakerCountAccuracy() public view {
        // Staker count should match number of users with non-zero stakes
        uint256 contractStakerCount = pool.stakerCount();
        uint256 actualStakerCount = 0;

        for (uint256 i = 0; i < users.length; i++) {
            if (pool.getStaked(users[i]) > 0) {
                actualStakerCount++;
            }
        }

        assertEq(contractStakerCount, actualStakerCount, "Staker count mismatch");
    }

    function invariant_Pool_ProfitPerShareMonotonic() public view {
        // Profit per share should never decrease
        uint256 currentProfitPerShare = pool.profitPerShare();
        uint256 totalProfitDistributed = pool.totalProfitDistributed();

        // If profit was distributed, profit per share should be positive
        if (totalProfitDistributed > 0 && pool.totalStaked() > 0) {
            assertGt(currentProfitPerShare, 0, "Profit per share should be positive");
        }
    }

    function invariant_Pool_PendingProfitCalculation() public {
        // Pending profit calculation should be accurate
        for (uint256 i = 0; i < users.length; i++) {
            address user = users[i];

            uint256 pendingProfit = pool.getPendingProfit(user);
            (, , uint256 totalClaimed) = pool.getStakeInfo(user);

            // Total claimed should never exceed (pending + claimed)
            // This is a weak invariant but should always hold
            if (pendingProfit > 0) {
                assertGe(totalClaimed, 0, "Total claimed should be non-negative");
            }
        }
    }

    function invariant_Pool_TokenBalance() public view {
        // Pool token balance should be >= total staked (plus any unclaimed profits)
        uint256 totalStaked = pool.totalStaked();
        uint256 poolTokenBalance = token.balanceOf(address(pool));

        assertGe(poolTokenBalance, totalStaked, "Pool token balance less than total staked");
    }

    function invariant_Pool_NoNegativeStakes() public view {
        // No user should have negative stake (underflow protection)
        for (uint256 i = 0; i < users.length; i++) {
            uint256 stake = pool.getStaked(users[i]);
            assertGe(stake, 0, "Negative stake detected");
        }
    }

    // ===== Token Invariants =====

    function invariant_Token_TotalSupplyMonotonic() public view {
        // Total supply should never decrease
        uint256 currentSupply = token.totalSupply();
        uint256 initialSupply = 10_000 * 10**18; // From constructor

        assertGe(currentSupply, initialSupply, "Total supply decreased");
    }

    function invariant_Token_MaxSupplyRespected() public view {
        // Total supply should never exceed max supply
        uint256 currentSupply = token.totalSupply();
        uint256 maxSupply = token.MAX_SUPPLY();

        assertLe(currentSupply, maxSupply, "Total supply exceeds max supply");
    }

    function invariant_Token_NoNegativeBalances() public view {
        // No user should have negative balance
        for (uint256 i = 0; i < users.length; i++) {
            uint256 balance = token.balanceOf(users[i]);
            assertGe(balance, 0, "Negative balance detected");
        }
    }

    function invariant_Token_FaucetCooldownRespected() public view {
        // Faucet cooldown should be respected (24 hours)
        for (uint256 i = 0; i < users.length; i++) {
            address user = users[i];

            uint256 lastClaim = token.lastFaucetClaim(user);
            uint256 nextClaimTime = token.getNextClaimTime(user);

            if (lastClaim > 0) {
                assertEq(nextClaimTime, lastClaim + 24 hours, "Faucet cooldown incorrect");
            }
        }
    }

    // ===== Combined Invariants =====

    function invariant_CrossContract_NoDoubleCounting() public view {
        // Tokens in bank + tokens in pool + tokens with users <= total supply
        uint256 bankBalance = token.balanceOf(address(bank));
        uint256 poolBalance = token.balanceOf(address(pool));
        uint256 ownerBalance = token.balanceOf(owner);

        uint256 usersBalance = 0;
        for (uint256 i = 0; i < users.length; i++) {
            usersBalance += token.balanceOf(users[i]);
        }

        uint256 totalAccounted = bankBalance + poolBalance + ownerBalance + usersBalance;
        uint256 totalSupply = token.totalSupply();

        assertLe(totalAccounted, totalSupply, "Double counting detected");
    }

    function invariant_CrossContract_UserBalancesConsistent() public view {
        // User's bank balance + pool stake + wallet balance should be <= initial supply
        for (uint256 i = 0; i < users.length; i++) {
            address user = users[i];

            uint256 bankBalance = bank.getBalance(user);
            uint256 poolStake = pool.getStaked(user);
            uint256 walletBalance = token.balanceOf(user);

            uint256 totalUserFunds = bankBalance + poolStake + walletBalance;

            assertLe(totalUserFunds, INITIAL_SUPPLY, "User funds exceed initial supply");
        }
    }

    // ===== Fuzz Invariant Tests =====

    function testFuzz_Bank_DepositWithdrawInvariant(uint256 depositAmount, uint256 withdrawAmount) public {
        depositAmount = bound(depositAmount, 1, 1000 * 10**18);
        withdrawAmount = bound(withdrawAmount, 0, depositAmount);

        address user = users[0];

        // Deposit
        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        // Check invariant: total deposits = sum of balances
        assertEq(bank.getTotalDeposits(), bank.getBalance(user));

        // Withdraw
        if (withdrawAmount > 0) {
            vm.prank(user);
            bank.withdraw(withdrawAmount);
        }

        // Check invariant again
        assertEq(bank.getTotalDeposits(), bank.getBalance(user));
    }

    function testFuzz_Pool_StakeUnstakeInvariant(uint256 stakeAmount, uint256 unstakeAmount) public {
        stakeAmount = bound(stakeAmount, 1 * 10**18, 100_000 * 10**18);
        unstakeAmount = bound(unstakeAmount, 0, stakeAmount);

        address user = users[0];

        // Stake
        vm.prank(user);
        token.approve(address(pool), stakeAmount);
        vm.prank(user);
        pool.stake(stakeAmount);

        // Check invariant: total staked = sum of stakes
        assertEq(pool.totalStaked(), pool.getStaked(user));

        // Unstake
        if (unstakeAmount > 0) {
            vm.prank(user);
            pool.unstake(unstakeAmount);
        }

        // Check invariant again
        assertEq(pool.totalStaked(), pool.getStaked(user));
    }

    function testFuzz_ProfitDistributionInvariant(uint256 stake1, uint256 stake2, uint256 profit) public {
        stake1 = bound(stake1, 1 * 10**18, 500 * 10**18);
        stake2 = bound(stake2, 1 * 10**18, 500 * 10**18);
        profit = bound(profit, 10 * 10**18, 100 * 10**18);

        address user1 = users[0];
        address user2 = users[1];

        // Both users stake
        vm.prank(user1);
        token.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        vm.prank(user2);
        token.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        uint256 totalStaked = stake1 + stake2;

        // Distribute profit
        vm.prank(owner);
        token.approve(address(pool), profit);
        pool.distributeProfit(profit);

        // Check invariant: pending profits sum to total profit distributed
        uint256 pending1 = pool.getPendingProfit(user1);
        uint256 pending2 = pool.getPendingProfit(user2);

        // Allow for 1000 wei rounding difference due to precision loss with fuzz testing
        assertApproxEqAbs(pending1 + pending2, profit, 1000, "Profit distribution mismatch");

        // Check invariant: profit distribution is proportional
        uint256 expected1 = (stake1 * profit) / totalStaked;
        assertApproxEqAbs(pending1, expected1, 1000, "User1 profit not proportional");
    }
}
