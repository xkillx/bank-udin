// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/investment/InvestmentPool.sol";
import "../src/tokens/UDINToken.sol";
import "../src/interfaces/IInvestmentPool.sol";

/**
 * @title InvestmentPoolTest
 * @notice Comprehensive test suite for InvestmentPool contract
 */
contract InvestmentPoolTest is Test {
    InvestmentPool public pool;
    UDINToken public udinToken;

    address public owner;
    address public user1;
    address public user2;
    address public user3;

    uint256 constant INITIAL_MINT = 1_000_000 * 10**18; // Increased for fuzz tests
    uint256 constant FAUCET_AMOUNT = 100 * 10**18;
    uint256 constant MIN_STAKE = 1 * 10**18;
    uint256 constant MAX_STAKE = 100_000 * 10**18;
    uint256 constant PROFIT_PRECISION = 1e18;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);
        user3 = address(0x3);

        // Deploy UDIN token
        udinToken = new UDINToken();

        // Deploy Investment pool
        pool = new InvestmentPool(address(udinToken));

        // Fund users with tokens
        vm.prank(owner);
        udinToken.mint(user1, INITIAL_MINT);
        vm.prank(owner);
        udinToken.mint(user2, INITIAL_MINT);
        vm.prank(owner);
        udinToken.mint(user3, INITIAL_MINT);
    }

    // ===== Basic Functionality Tests =====

    function test_Stake_Success() public {
        uint256 stakeAmount = 500 * 10**18;

        // Approve pool contract
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);

        // Stake
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Verify stake
        assertEq(pool.getStaked(user1), stakeAmount);
        assertEq(pool.totalStaked(), stakeAmount);
        assertEq(pool.stakerCount(), 1);
    }

    function test_Stake_ZeroAmount() public {
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);

        vm.expectRevert(
            abi.encodeWithSelector(IInvestmentPool.InvalidAmount.selector, 0)
        );
        vm.prank(user1);
        pool.stake(0);
    }

    function test_Stake_BelowMin() public {
        uint256 stakeAmount = MIN_STAKE - 1;

        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);

        vm.expectRevert();
        vm.prank(user1);
        pool.stake(stakeAmount);
    }

    function test_Stake_MultipleUsers() public {
        uint256 stake1 = 300 * 10**18;
        uint256 stake2 = 500 * 10**18;
        uint256 stake3 = 200 * 10**18;

        // User 1 stakes
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        // User 2 stakes
        vm.prank(user2);
        udinToken.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        // User 3 stakes
        vm.prank(user3);
        udinToken.approve(address(pool), stake3);
        vm.prank(user3);
        pool.stake(stake3);

        // Verify all stakes
        assertEq(pool.getStaked(user1), stake1);
        assertEq(pool.getStaked(user2), stake2);
        assertEq(pool.getStaked(user3), stake3);
        assertEq(pool.totalStaked(), stake1 + stake2 + stake3);
        assertEq(pool.stakerCount(), 3);
    }

    function test_Unstake_Success() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 unstakeAmount = 400 * 10**18;

        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Unstake
        vm.prank(user1);
        pool.unstake(unstakeAmount);

        // Verify
        assertEq(pool.getStaked(user1), stakeAmount - unstakeAmount);
        assertEq(pool.totalStaked(), stakeAmount - unstakeAmount);
        assertEq(pool.stakerCount(), 1); // Still a staker
    }

    function test_Unstake_All() public {
        uint256 stakeAmount = 500 * 10**18;

        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Unstake all
        vm.prank(user1);
        pool.unstake(stakeAmount);

        // Verify
        assertEq(pool.getStaked(user1), 0);
        assertEq(pool.totalStaked(), 0);
        assertEq(pool.stakerCount(), 0); // No longer a staker
    }

    function test_Unstake_ZeroAmount() public {
        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        vm.expectRevert(
            abi.encodeWithSelector(IInvestmentPool.InvalidAmount.selector, 0)
        );
        vm.prank(user1);
        pool.unstake(0);
    }

    function test_Unstake_InsufficientStake() public {
        // Setup: Stake 100 UDIN
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        // Try to unstake 200 UDIN
        vm.expectRevert(
            abi.encodeWithSelector(
                IInvestmentPool.InsufficientStake.selector,
                200 * 10**18,
                100 * 10**18
            )
        );
        vm.prank(user1);
        pool.unstake(200 * 10**18);
    }

    function test_Unstake_WithoutStake() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IInvestmentPool.InsufficientStake.selector,
                100 * 10**18,
                0
            )
        );
        vm.prank(user1);
        pool.unstake(100 * 10**18);
    }

    function test_Stake_IncreaseStake() public {
        uint256 stake1 = 300 * 10**18;
        uint256 stake2 = 200 * 10**18;

        // First stake
        vm.prank(user1);
        udinToken.approve(address(pool), stake1 + stake2);
        vm.prank(user1);
        pool.stake(stake1);

        // Second stake (increase)
        vm.prank(user1);
        pool.stake(stake2);

        // Verify
        assertEq(pool.getStaked(user1), stake1 + stake2);
        assertEq(pool.totalStaked(), stake1 + stake2);
        assertEq(pool.stakerCount(), 1); // Still only 1 staker
    }

    // ===== Profit Distribution Tests =====

    function test_DistributeProfit_Success() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Distribute profit
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Verify profit per share
        (,, , uint256 profitPerShare) = pool.getPoolStats();
        assertEq(profitPerShare, (profitAmount * PROFIT_PRECISION) / stakeAmount);
    }

    function test_DistributeProfit_WithNoStakers() public {
        uint256 profitAmount = 100 * 10**18;

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);

        vm.expectRevert(
            abi.encodeWithSelector(IInvestmentPool.NoStakersInPool.selector)
        );
        pool.distributeProfit(profitAmount);
    }

    function test_DistributeProfit_ZeroAmount() public {
        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        vm.expectRevert(
            abi.encodeWithSelector(IInvestmentPool.InvalidAmount.selector, 0)
        );
        pool.distributeProfit(0);
    }

    function test_DistributeProfit_MultipleUsers() public {
        uint256 stake1 = 300 * 10**18;
        uint256 stake2 = 500 * 10**18;
        uint256 stake3 = 200 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup: Multiple users stake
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

        uint256 totalStaked = stake1 + stake2 + stake3;

        // Distribute profit
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Calculate expected profits
        uint256 expectedProfit1 = (stake1 * profitAmount) / totalStaked;
        uint256 expectedProfit2 = (stake2 * profitAmount) / totalStaked;
        uint256 expectedProfit3 = (stake3 * profitAmount) / totalStaked;

        // Verify pending profits
        assertEq(pool.getPendingProfit(user1), expectedProfit1);
        assertEq(pool.getPendingProfit(user2), expectedProfit2);
        assertEq(pool.getPendingProfit(user3), expectedProfit3);

        // Verify total
        assertEq(
            pool.getPendingProfit(user1) +
            pool.getPendingProfit(user2) +
            pool.getPendingProfit(user3),
            profitAmount
        );
    }

    // ===== Profit Claiming Tests =====

    function test_ClaimProfit_Success() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup: Stake and distribute profit
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Get balance before claim
        uint256 balanceBefore = udinToken.balanceOf(user1);

        // Claim profit
        vm.prank(user1);
        pool.claimProfit();

        // Verify
        assertEq(udinToken.balanceOf(user1), balanceBefore + profitAmount);
        assertEq(pool.getPendingProfit(user1), 0);

        (, , uint256 totalClaimed) = pool.getStakeInfo(user1);
        assertEq(totalClaimed, profitAmount);
    }

    function test_ClaimProfit_NoProfitToClaim() public {
        // Setup: Stake but no profit distributed
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        vm.expectRevert(
            abi.encodeWithSelector(IInvestmentPool.NoProfitToClaim.selector)
        );
        vm.prank(user1);
        pool.claimProfit();
    }

    function test_ClaimProfit_MultipleDistributions() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profit1 = 100 * 10**18;
        uint256 profit2 = 50 * 10**18;

        // Setup
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        // First distribution
        vm.prank(owner);
        udinToken.approve(address(pool), profit1 + profit2);
        pool.distributeProfit(profit1);

        // Claim first profit
        vm.prank(user1);
        pool.claimProfit();
        assertEq(pool.getPendingProfit(user1), 0);

        // Second distribution
        vm.prank(owner);
        pool.distributeProfit(profit2);

        // Claim second profit
        (, , uint256 totalClaimedBefore) = pool.getStakeInfo(user1);
        vm.prank(user1);
        pool.claimProfit();

        (, , uint256 totalClaimedAfter) = pool.getStakeInfo(user1);
        assertEq(totalClaimedAfter - totalClaimedBefore, profit2);
    }

    function test_ClaimProfit_PartialStake() public {
        uint256 stake1 = 1000 * 10**18;
        uint256 unstakeAmount = 400 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup: Stake
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        // Distribute profit
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Unstake partially (profit should not be affected)
        vm.prank(user1);
        pool.unstake(unstakeAmount);

        // Verify profit is still claimable
        assertEq(pool.getPendingProfit(user1), profitAmount);

        // Claim profit
        vm.prank(user1);
        pool.claimProfit();

        assertEq(pool.getPendingProfit(user1), 0);
    }

    // ===== Access Control Tests =====

    function test_DistributeProfit_NotOwner() public {
        // Setup: Stake first
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        // User tries to distribute profit
        vm.prank(user1);
        udinToken.approve(address(pool), 50 * 10**18);

        vm.expectRevert();
        vm.prank(user1);
        pool.distributeProfit(50 * 10**18);
    }

    function test_Pause_NotOwner() public {
        vm.expectRevert();
        vm.prank(user1);
        pool.pause();
    }

    function test_Unpause_NotOwner() public {
        vm.expectRevert();
        vm.prank(user1);
        pool.unpause();
    }

    function test_Pause_Success() public {
        pool.pause();

        // Verify staking is paused
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);

        vm.expectRevert();
        vm.prank(user1);
        pool.stake(100 * 10**18);
    }

    function test_Unpause_Success() public {
        pool.pause();
        pool.unpause();

        // Verify staking works again
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        assertEq(pool.getStaked(user1), 100 * 10**18);
    }

    // ===== View Functions Tests =====

    function test_GetStakeInfo() public {
        uint256 stakeAmount = 500 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup: Stake and distribute profit
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Get stake info
        (uint256 staked, uint256 pendingProfit, uint256 totalClaimed) = pool.getStakeInfo(user1);

        assertEq(staked, stakeAmount);
        assertEq(pendingProfit, profitAmount);
        assertEq(totalClaimed, 0);
    }

    function test_GetPoolStats() public {
        uint256 stake1 = 300 * 10**18;
        uint256 stake2 = 500 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        // Setup
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        vm.prank(user2);
        udinToken.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Get pool stats
        (
            uint256 totalStaked,
            uint256 totalProfitDistributed,
            uint256 stakerCount,
            uint256 profitPerShare
        ) = pool.getPoolStats();

        assertEq(totalStaked, stake1 + stake2);
        assertEq(totalProfitDistributed, profitAmount);
        assertEq(stakerCount, 2);
        assertGt(profitPerShare, 0);
    }

    function test_GetUDINToken() public {
        assertEq(pool.getUDINToken(), address(udinToken));
    }

    function test_GetPendingProfit_NoStake() public {
        assertEq(pool.getPendingProfit(user1), 0);
    }

    function test_GetPendingProfit_NoProfit() public {
        vm.prank(user1);
        udinToken.approve(address(pool), 100 * 10**18);
        vm.prank(user1);
        pool.stake(100 * 10**18);

        assertEq(pool.getPendingProfit(user1), 0);
    }

    // ===== Integration Tests =====

    function test_FullFlow_StakeToClaim() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;
        uint256 unstakeAmount = 300 * 10**18;

        // 1. Stake
        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);
        assertEq(pool.getStaked(user1), stakeAmount);

        // 2. Distribute profit
        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);
        assertEq(pool.getPendingProfit(user1), profitAmount);

        // 3. Unstake partially
        vm.prank(user1);
        pool.unstake(unstakeAmount);
        assertEq(pool.getStaked(user1), stakeAmount - unstakeAmount);
        assertEq(pool.getPendingProfit(user1), profitAmount); // Profit unchanged

        // 4. Claim profit
        vm.prank(user1);
        pool.claimProfit();
        assertEq(pool.getPendingProfit(user1), 0);

        // 5. Unstake remaining
        vm.prank(user1);
        pool.unstake(stakeAmount - unstakeAmount);
        assertEq(pool.getStaked(user1), 0);
        assertEq(pool.stakerCount(), 0);
    }

    // ===== Fuzz Tests =====

    function testFuzz_Stake(uint256 amount) public {
        // Bound amount
        amount = bound(amount, MIN_STAKE, MAX_STAKE);

        vm.prank(user1);
        udinToken.approve(address(pool), amount);
        vm.prank(user1);
        pool.stake(amount);

        assertEq(pool.getStaked(user1), amount);
    }

    function testFuzz_ProfitDistribution(uint256 stake1, uint256 stake2, uint256 profit) public {
        // Bound values to reasonable amounts that won't exceed owner's balance
        stake1 = bound(stake1, MIN_STAKE, 500 * 10**18); // Max 500 UDIN
        stake2 = bound(stake2, MIN_STAKE, 500 * 10**18); // Max 500 UDIN
        profit = bound(profit, 10 * 10**18, 100 * 10**18); // Max 100 UDIN profit

        // Setup stakes
        vm.prank(user1);
        udinToken.approve(address(pool), stake1);
        vm.prank(user1);
        pool.stake(stake1);

        vm.prank(user2);
        udinToken.approve(address(pool), stake2);
        vm.prank(user2);
        pool.stake(stake2);

        uint256 totalStaked = stake1 + stake2;

        // Ensure profit is divisible by total stakes to avoid precision issues
        uint256 profitPerUnit = profit / totalStaked;
        if (profitPerUnit == 0) profitPerUnit = 1;
        profit = profitPerUnit * totalStaked;

        // Distribute profit
        vm.prank(owner);
        udinToken.approve(address(pool), profit);
        pool.distributeProfit(profit);

        // Verify proportional distribution (allow small rounding difference)
        uint256 expectedProfit1 = (stake1 * profit) / totalStaked;
        uint256 expectedProfit2 = (stake2 * profit) / totalStaked;

        // Allow 1 wei tolerance for rounding errors
        assertApproxEqAbs(pool.getPendingProfit(user1), expectedProfit1, 1);
        assertApproxEqAbs(pool.getPendingProfit(user2), expectedProfit2, 1);
    }

    // ===== Event Tests =====

    function test_Event_Staked() public {
        uint256 stakeAmount = 500 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);

        // Record expected event logs
        vm.recordLogs();
        vm.prank(user1);
        pool.stake(stakeAmount);

        // Verify Staked event was emitted
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool foundStakedEvent = false;
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == keccak256("Staked(address,uint256,uint256,uint256)")) {
                foundStakedEvent = true;
                assertEq(address(uint160(uint256(logs[i].topics[1]))), user1);
                break;
            }
        }
        assertTrue(foundStakedEvent, "Staked event not found");
    }

    function test_Event_Unstaked() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 unstakeAmount = 400 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.recordLogs();
        vm.prank(user1);
        pool.unstake(unstakeAmount);

        // Verify Unstaked event was emitted
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool foundUnstakedEvent = false;
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == keccak256("Unstaked(address,uint256,uint256,uint256)")) {
                foundUnstakedEvent = true;
                break;
            }
        }
        assertTrue(foundUnstakedEvent, "Unstaked event not found");
    }

    function test_Event_ProfitDistributed() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);

        vm.recordLogs();
        vm.prank(owner);
        pool.distributeProfit(profitAmount);

        // Verify ProfitDistributed event was emitted
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool foundProfitDistributedEvent = false;
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == keccak256("ProfitDistributed(address,uint256,uint256,uint256)")) {
                foundProfitDistributedEvent = true;
                break;
            }
        }
        assertTrue(foundProfitDistributedEvent, "ProfitDistributed event not found");
    }

    function test_Event_ProfitClaimed() public {
        uint256 stakeAmount = 1000 * 10**18;
        uint256 profitAmount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(pool), stakeAmount);
        vm.prank(user1);
        pool.stake(stakeAmount);

        vm.prank(owner);
        udinToken.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        vm.recordLogs();
        vm.prank(user1);
        pool.claimProfit();

        // Verify ProfitClaimed event was emitted
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool foundProfitClaimedEvent = false;
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].topics[0] == keccak256("ProfitClaimed(address,uint256,uint256,uint256)")) {
                foundProfitClaimedEvent = true;
                break;
            }
        }
        assertTrue(foundProfitClaimedEvent, "ProfitClaimed event not found");
    }
}
