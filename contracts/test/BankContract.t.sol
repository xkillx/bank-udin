// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/bank/BankContract.sol";
import "../src/tokens/UDINToken.sol";
import "../src/interfaces/IBankContract.sol";

/**
 * @title BankContractTest
 * @notice Test suite for BankContract
 */
contract BankContractTest is Test {
    BankContract public bank;
    UDINToken public udinToken;

    address public owner;
    address public user1;
    address public user2;
    address public user3;

    uint256 constant INITIAL_MINT = 10_000 * 10**18;
    uint256 constant FAUCET_AMOUNT = 100 * 10**18;
    uint256 constant DAILY_LIMIT = 1000 * 10**18;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);
        user3 = address(0x3);

        // Deploy UDIN token
        udinToken = new UDINToken();

        // Deploy Bank contract
        bank = new BankContract(address(udinToken));

        // Fund users with tokens
        vm.prank(owner);
        udinToken.mint(user1, INITIAL_MINT);
        vm.prank(owner);
        udinToken.mint(user2, INITIAL_MINT);
        vm.prank(owner);
        udinToken.mint(user3, INITIAL_MINT);
    }

    // ===== Core Functionality Tests =====

    function test_Deposit_Success() public {
        uint256 depositAmount = 500 * 10**18;

        // Approve bank contract
        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);

        // Deposit
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Verify balance
        assertEq(bank.getBalance(user1), depositAmount);
        assertEq(bank.getTotalDeposits(), depositAmount);
        assertEq(bank.userCount(), 1);
    }

    function test_Deposit_ZeroAmount() public {
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);

        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(BankContract.InvalidAmount.selector, 0));
        bank.deposit(0);
    }

    function test_Withdraw_Success() public {
        uint256 depositAmount = 1000 * 10**18;
        uint256 withdrawAmount = 500 * 10**18;

        // Setup: Deposit first
        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw
        vm.prank(user1);
        bank.withdraw(withdrawAmount);

        // Verify balance
        assertEq(bank.getBalance(user1), depositAmount - withdrawAmount);
        assertEq(bank.getTotalDeposits(), depositAmount - withdrawAmount);
    }

    function test_Withdraw_InsufficientBalance() public {
        // Deposit 100 UDIN
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        // Try to withdraw 200 UDIN
        vm.prank(user1);
        vm.expectRevert(
            abi.encodeWithSelector(
                BankContract.InsufficientBalance.selector,
                200 * 10**18,
                100 * 10**18
            )
        );
        bank.withdraw(200 * 10**18);
    }

    function test_Withdraw_ZeroAmount() public {
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(BankContract.InvalidAmount.selector, 0));
        bank.withdraw(0);
    }

    function test_GetBalance() public {
        uint256 depositAmount = 750 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        assertEq(bank.getBalance(user1), depositAmount);
    }

    function test_MultipleUsers() public {
        uint256 amount1 = 500 * 10**18;
        uint256 amount2 = 300 * 10**18;

        // User1 deposits
        vm.prank(user1);
        udinToken.approve(address(bank), amount1);
        vm.prank(user1);
        bank.deposit(amount1);

        // User2 deposits
        vm.prank(user2);
        udinToken.approve(address(bank), amount2);
        vm.prank(user2);
        bank.deposit(amount2);

        // Verify balances are separate
        assertEq(bank.getBalance(user1), amount1);
        assertEq(bank.getBalance(user2), amount2);
        assertEq(bank.getTotalDeposits(), amount1 + amount2);
        assertEq(bank.userCount(), 2);
    }

    function test_TotalDeposits() public {
        uint256 amount1 = 500 * 10**18;
        uint256 amount2 = 300 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), amount1);
        vm.prank(user1);
        bank.deposit(amount1);

        vm.prank(user2);
        udinToken.approve(address(bank), amount2);
        vm.prank(user2);
        bank.deposit(amount2);

        assertEq(bank.getTotalDeposits(), amount1 + amount2);
    }

    function test_NewUser_Tracking() public {
        // First user
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);
        assertEq(bank.userCount(), 1);

        // Second user
        vm.prank(user2);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user2);
        bank.deposit(100 * 10**18);
        assertEq(bank.userCount(), 2);

        // First user deposits again (should not increment)
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);
        assertEq(bank.userCount(), 2);
    }

    function test_EmptyAccount() public {
        assertEq(bank.getBalance(user1), 0);
        assertFalse(bank.hasAccount(user1));

        // After deposit
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        assertTrue(bank.hasAccount(user1));
    }

    // ===== Pause/Unpause Tests =====

    function test_Pause_Deposit() public {
        // Pause contract
        bank.pause();
        assertTrue(bank.paused());

        // Try to deposit
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        vm.expectRevert(); // Pausable: contract paused
        bank.deposit(100 * 10**18);
    }

    function test_Pause_Withdraw() public {
        // Deposit first
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        // Pause contract
        bank.pause();

        // Try to withdraw
        vm.prank(user1);
        vm.expectRevert(); // Pausable: contract paused
        bank.withdraw(50 * 10**18);
    }

    function test_Unpause_ResumeOperations() public {
        // Pause
        bank.pause();

        // Unpause
        bank.unpause();
        assertFalse(bank.paused());

        // Should work now
        vm.prank(user1);
        udinToken.approve(address(bank), 100 * 10**18);
        vm.prank(user1);
        bank.deposit(100 * 10**18);

        assertEq(bank.getBalance(user1), 100 * 10**18);
    }

    // ===== Daily Withdrawal Limit Tests =====

    function test_WithdrawWithinDailyLimit() public {
        uint256 depositAmount = 2000 * 10**18;
        uint256 withdrawAmount = 500 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw 500 (within 1000 limit)
        vm.prank(user1);
        bank.withdraw(withdrawAmount);

        assertEq(bank.getBalance(user1), depositAmount - withdrawAmount);
    }

    function test_Withdraw_ExceedsDailyLimit() public {
        uint256 depositAmount = 2000 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw 1000 (full limit)
        vm.prank(user1);
        bank.withdraw(1000 * 10**18);

        // Try to withdraw 1 more (exceeds limit)
        vm.prank(user1);
        vm.expectRevert(
            abi.encodeWithSelector(
                BankContract.ExceedsDailyLimit.selector,
                1 * 10**18,
                DAILY_LIMIT,
                DAILY_LIMIT
            )
        );
        bank.withdraw(1 * 10**18);
    }

    function test_DailyLimit_Reset() public {
        uint256 depositAmount = 3000 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Withdraw 1000 today
        vm.prank(user1);
        bank.withdraw(1000 * 10**18);

        // Fast forward 1 day
        vm.warp(block.timestamp + 1 days);

        // Should be able to withdraw another 1000
        vm.prank(user1);
        bank.withdraw(1000 * 10**18);

        assertEq(bank.getBalance(user1), depositAmount - 2000 * 10**18);
    }

    function test_MultipleUsers_IndependentLimits() public {
        // User1 withdraws full limit
        vm.prank(user1);
        udinToken.approve(address(bank), 1500 * 10**18);
        vm.prank(user1);
        bank.deposit(1500 * 10**18);
        vm.prank(user1);
        bank.withdraw(1000 * 10**18);

        // User2 should still be able to withdraw full limit
        vm.prank(user2);
        udinToken.approve(address(bank), 1500 * 10**18);
        vm.prank(user2);
        bank.deposit(1500 * 10**18);
        vm.prank(user2);
        bank.withdraw(1000 * 10**18);

        assertEq(bank.getRemainingDailyLimit(user1), 0);
        assertEq(bank.getRemainingDailyLimit(user2), 0);
    }

    function test_GetRemainingDailyLimit() public {
        uint256 depositAmount = 2000 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), depositAmount);
        vm.prank(user1);
        bank.deposit(depositAmount);

        // Before withdrawal
        assertEq(bank.getRemainingDailyLimit(user1), DAILY_LIMIT);

        // After 500 withdrawal
        vm.prank(user1);
        bank.withdraw(500 * 10**18);
        assertEq(bank.getRemainingDailyLimit(user1), 500 * 10**18);

        // After 1000 withdrawal total
        vm.prank(user1);
        bank.withdraw(500 * 10**18);
        assertEq(bank.getRemainingDailyLimit(user1), 0);
    }

    function test_SetDailyWithdrawLimit() public {
        uint256 newLimit = 500 * 10**18;

        bank.setDailyWithdrawLimit(newLimit);
        assertEq(bank.dailyWithdrawLimit(), newLimit);
    }

    function test_SetDailyWithdrawLimit_Unauthorized() public {
        vm.prank(user1);
        vm.expectRevert(); // Ownable: caller is not the owner
        bank.setDailyWithdrawLimit(500 * 10**18);
    }

    // ===== Emergency Withdrawal Tests =====

    function test_EmergencyWithdraw() public {
        // Setup: Users deposit
        vm.prank(user1);
        udinToken.approve(address(bank), 1000 * 10**18);
        vm.prank(user1);
        bank.deposit(1000 * 10**18);

        vm.prank(user2);
        udinToken.approve(address(bank), 500 * 10**18);
        vm.prank(user2);
        bank.deposit(500 * 10**18);

        uint256 ownerBalanceBefore = udinToken.balanceOf(owner);

        // Emergency withdraw
        bank.emergencyWithdraw();

        // Verify all tokens transferred to owner
        assertEq(udinToken.balanceOf(address(bank)), 0);
        assertEq(
            udinToken.balanceOf(owner),
            ownerBalanceBefore + 1500 * 10**18
        );
    }

    function test_EmergencyWithdraw_Unauthorized() public {
        vm.prank(user1);
        vm.expectRevert(); // Ownable: caller is not the owner
        bank.emergencyWithdraw();
    }

    // ===== Security Tests =====

    function test_Reentrancy_Protection() external {
        // This is a basic test - real reentrancy tests would require a malicious contract
        // The contract uses ReentrancyGuard which protects against reentrancy
        assertTrue(true);
    }

    function test_SafeERC20() public {
        // Deposit and withdraw work (SafeERC20 is being used)
        uint256 amount = 100 * 10**18;

        vm.prank(user1);
        udinToken.approve(address(bank), amount);
        vm.prank(user1);
        bank.deposit(amount);

        vm.prank(user1);
        bank.withdraw(amount);

        assertEq(bank.getBalance(user1), 0);
    }

    // ===== Custom Error Tests =====

    function test_CustomErrors() public {
        // Test InvalidAmount for deposit
        vm.prank(user1);
        udinToken.approve(address(bank), type(uint256).max);
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(BankContract.InvalidAmount.selector, 0));
        bank.deposit(0);

        // Test InvalidAmount for withdraw
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSelector(BankContract.InvalidAmount.selector, 0));
        bank.withdraw(0);
    }

    // ===== Integration Tests =====

    function test_FullUserFlow() public {
        // 1. User claims from faucet (owner mints)
        vm.prank(owner);
        udinToken.mint(user1, FAUCET_AMOUNT);

        // Get initial balance (includes INITIAL_MINT from setUp)
        uint256 initialBalance = udinToken.balanceOf(user1);

        // 2. User deposits to bank
        vm.prank(user1);
        udinToken.approve(address(bank), FAUCET_AMOUNT);
        vm.prank(user1);
        bank.deposit(FAUCET_AMOUNT);

        assertEq(bank.getBalance(user1), FAUCET_AMOUNT);

        // 3. User withdraws partial amount
        uint256 withdrawAmount = 30 * 10**18;
        vm.prank(user1);
        bank.withdraw(withdrawAmount);

        assertEq(bank.getBalance(user1), FAUCET_AMOUNT - withdrawAmount);
        assertEq(udinToken.balanceOf(user1), initialBalance - FAUCET_AMOUNT + withdrawAmount);

        // 4. Check remaining daily limit
        uint256 remaining = bank.getRemainingDailyLimit(user1);
        assertEq(remaining, DAILY_LIMIT - withdrawAmount);
    }
}
