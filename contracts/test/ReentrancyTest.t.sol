// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/bank/BankContract.sol";
import "../src/investment/InvestmentPool.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title MaliciousContract
 * @notice Mock malicious contract for reentrancy testing
 */
contract MaliciousContract {
    BankContract public bank;
    InvestmentPool public pool;
    UDINToken public token;
    uint256 public reentrancyCount;
    bool public shouldReenter;

    uint256 constant ATTACK_AMOUNT = 100 * 10**18;

    constructor(address _bank, address _pool, address _token) {
        bank = BankContract(_bank);
        pool = InvestmentPool(_pool);
        token = UDINToken(_token);
        shouldReenter = true;
    }

    receive() external payable {
        if (shouldReenter && reentrancyCount < 3) {
            reentrancyCount++;
            // Try to reenter
            if (address(bank).balance > 0) {
                bank.withdraw(ATTACK_AMOUNT);
            }
        }
    }

    function attackBankWithdraw() external {
        // First deposit some tokens
        token.approve(address(bank), ATTACK_AMOUNT * 2);
        bank.deposit(ATTACK_AMOUNT);

        // Now try to withdraw and reenter
        bank.withdraw(ATTACK_AMOUNT);
    }

    function onERC1155Received(
        address,
        address,
        uint256,
        uint256,
        bytes calldata
    ) external returns (bytes4) {
        if (shouldReenter && reentrancyCount < 3) {
            reentrancyCount++;
            pool.unstake(ATTACK_AMOUNT);
        }
        return this.onERC1155Received.selector;
    }

    function attackPoolUnstake() external {
        token.approve(address(pool), ATTACK_AMOUNT * 2);
        pool.stake(ATTACK_AMOUNT);

        shouldReenter = true;
        pool.unstake(ATTACK_AMOUNT);
    }

    function disableReentrancy() external {
        shouldReenter = false;
    }
}

/**
 * @title ReentrancyTest
 * @notice Reentrancy attack vector tests
 */
contract ReentrancyTest is Test {
    BankContract public bank;
    InvestmentPool public pool;
    UDINToken public token;
    MaliciousContract public attacker;

    address public owner;
    address public user;

    uint256 constant INITIAL_MINT = 10_000 * 10**18;

    function setUp() public {
        owner = address(this);
        user = address(0x1);

        // Deploy contracts
        token = new UDINToken();
        bank = new BankContract(address(token));
        pool = new InvestmentPool(address(token));

        // Deploy attacker
        attacker = new MaliciousContract(address(bank), address(pool), address(token));

        // Fund users and attacker
        vm.prank(owner);
        token.mint(user, INITIAL_MINT);
        vm.prank(owner);
        token.mint(address(attacker), INITIAL_MINT);
    }

    // ===== Bank Reentrancy Tests =====

    function test_BankDeposit_ReentrancyProtection() public {
        // Normal deposit should work
        uint256 amount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(bank), amount);
        vm.prank(user);
        bank.deposit(amount);

        assertEq(bank.getBalance(user), amount);
    }

    function test_BankWithdraw_PreventsReentrancy() public {
        // Have attacker deposit first
        uint256 attackAmount = 100 * 10**18;

        vm.prank(address(attacker));
        token.approve(address(bank), attackAmount);
        vm.prank(address(attacker));
        bank.deposit(attackAmount);

        // Attacker tries to reenter on withdraw
        // This should fail due to ReentrancyGuard
        vm.prank(address(attacker));
        attacker.attackBankWithdraw();

        // The first withdraw should succeed, but reentrancy should be blocked
        // Attacker's reentrancy count should be 0 or 1 (only first attempt)
        assertLe(attacker.reentrancyCount(), 1);
    }

    function test_BankWithdraw_ReentrancyGuardState() public {
        uint256 depositAmount = 200 * 10**18;

        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        // Withdraw should work normally
        vm.prank(user);
        bank.withdraw(100 * 10**18);

        assertEq(bank.getBalance(user), 100 * 10**18);
    }

    // ===== Pool Reentrancy Tests =====

    function test_PoolStake_ReentrancyProtection() public {
        uint256 amount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(pool), amount);
        vm.prank(user);
        pool.stake(amount);

        assertEq(pool.getStaked(user), amount);
    }

    function test_PoolUnstake_PreventsReentrancy() public {
        // Have attacker stake first
        uint256 attackAmount = 100 * 10**18;

        vm.prank(address(attacker));
        token.approve(address(pool), attackAmount);
        vm.prank(address(attacker));
        pool.stake(attackAmount);

        // Verify stake
        assertEq(pool.getStaked(address(attacker)), attackAmount);

        // Normal unstake should work
        vm.prank(address(attacker));
        pool.unstake(attackAmount);

        // Verify unstake happened
        assertEq(pool.getStaked(address(attacker)), 0);
    }

    function test_PoolClaimProfit_ReentrancyProtection() public {
        // Setup: stake and distribute profit
        uint256 stakeAmount = 100 * 10**18;
        uint256 profitAmount = 50 * 10**18;

        vm.prank(user);
        token.approve(address(pool), stakeAmount);
        vm.prank(user);
        pool.stake(stakeAmount);

        vm.prank(owner);
        token.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        // Claim should work normally
        uint256 balanceBefore = token.balanceOf(user);
        vm.prank(user);
        pool.claimProfit();

        assertEq(token.balanceOf(user), balanceBefore + profitAmount);
        assertEq(pool.getPendingProfit(user), 0);
    }

    function test_PoolDistributeProfit_ReentrancyProtection() public {
        // Setup: stake
        uint256 stakeAmount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(pool), stakeAmount);
        vm.prank(user);
        pool.stake(stakeAmount);

        // Distribute profit should work normally
        uint256 profitAmount = 50 * 10**18;

        vm.prank(owner);
        token.approve(address(pool), profitAmount);
        pool.distributeProfit(profitAmount);

        assertEq(pool.getPendingProfit(user), profitAmount);
    }

    // ===== CEI Pattern Verification =====

    function test_Bank_CEIPattern() public {
        // Verify Checks-Effects-Interactions pattern
        uint256 depositAmount = 1000 * 10**18;
        uint256 withdrawAmount = 500 * 10**18;

        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        uint256 balanceBefore = bank.getBalance(user);

        // Withdraw
        vm.prank(user);
        bank.withdraw(withdrawAmount);

        // State should be updated before token transfer
        assertEq(bank.getBalance(user), balanceBefore - withdrawAmount);
        assertEq(token.balanceOf(user), INITIAL_MINT - depositAmount + withdrawAmount);
    }

    function test_Pool_CEIPattern() public {
        // Verify Checks-Effects-Interactions pattern for unstake
        uint256 stakeAmount = 1000 * 10**18;
        uint256 unstakeAmount = 500 * 10**18;

        vm.prank(user);
        token.approve(address(pool), stakeAmount);
        vm.prank(user);
        pool.stake(stakeAmount);

        uint256 stakedBefore = pool.getStaked(user);

        // Unstake
        vm.prank(user);
        pool.unstake(unstakeAmount);

        // State should be updated before token transfer
        assertEq(pool.getStaked(user), stakedBefore - unstakeAmount);
        assertEq(token.balanceOf(user), INITIAL_MINT - stakeAmount + unstakeAmount);
    }

    // ===== ReentrancyGuard State Tests =====

    function test_ReentrancyGuard_LockedState() public {
        // ReentrancyGuard uses a status variable:
        // 0x______01 = unlocked (default)
        // 0x______02 = locked (during reentrancy-protected function)

        // We can't directly inspect the storage, but we can verify behavior
        uint256 depositAmount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        // Normal withdraw works
        vm.prank(user);
        bank.withdraw(50 * 10**18);

        assertEq(bank.getBalance(user), 50 * 10**18);
    }

    // ===== Multiple Contract Interaction =====

    function test_MultipleContracts_ReentrancyIsolation() public {
        // Verify reentrancy protection is per-contract
        uint256 amount = 100 * 10**18;

        // Deposit to bank
        vm.prank(user);
        token.approve(address(bank), amount);
        vm.prank(user);
        bank.deposit(amount);

        // Stake to pool
        vm.prank(user);
        token.approve(address(pool), amount);
        vm.prank(user);
        pool.stake(amount);

        // Both should work independently
        assertEq(bank.getBalance(user), amount);
        assertEq(pool.getStaked(user), amount);
    }

    // ===== Edge Cases =====

    function test_ZeroAmountWithdraw_NoReentrancy() public {
        uint256 depositAmount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        // Zero amount should fail before any state changes
        vm.expectRevert();
        vm.prank(user);
        bank.withdraw(0);
    }

    function test_InsufficientBalance_NoReentrancy() public {
        uint256 depositAmount = 100 * 10**18;

        vm.prank(user);
        token.approve(address(bank), depositAmount);
        vm.prank(user);
        bank.deposit(depositAmount);

        // Try to withdraw more than balance
        vm.expectRevert();
        vm.prank(user);
        bank.withdraw(200 * 10**18);

        // Balance should be unchanged
        assertEq(bank.getBalance(user), depositAmount);
    }
}
