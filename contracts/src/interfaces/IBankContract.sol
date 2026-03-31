// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IBankContract
 * @notice Interface for Bank Contract
 */
interface IBankContract {
    // Custom Errors
    error InsufficientBalance(uint256 requested, uint256 available);
    error ExceedsDailyLimit(uint256 requested, uint256 limit, uint256 withdrawn);
    error InvalidAmount(uint256 amount);
    error ZeroAddress();
    error InvalidTokenAddress();

    // Events
    event Deposited(address indexed user, uint256 amount, uint256 timestamp);
    event Withdrawn(address indexed user, uint256 amount, uint256 timestamp);
    event EmergencyWithdrawal(address indexed admin, uint256 amount);
    event WithdrawalLimitUpdated(uint256 oldLimit, uint256 newLimit);

    // Core Functions
    function deposit(uint256 amount) external;
    function depositFor(address user, uint256 amount) external;
    function withdraw(uint256 amount) external;
    function getBalance(address user) external view returns (uint256);
    function getTotalDeposits() external view returns (uint256);
    function hasAccount(address user) external view returns (bool);

    // Daily Limit Functions
    function getRemainingDailyLimit(address user) external view returns (uint256);
    function dailyWithdrawLimit() external view returns (uint256);
    function dailyWithdrawn(address user) external view returns (uint256);

    // Admin Functions
    function pause() external;
    function unpause() external;
    function setDailyWithdrawLimit(uint256 _newLimit) external;
    function emergencyWithdraw() external;

    // Paused State
    function paused() external view returns (bool);
}
