// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title BankContract
 * @notice Bank deposit/withdraw system for Bank Udin
 * @dev Users can deposit and withdraw UDIN tokens with daily limits
 */
contract BankContract is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // Custom Errors for gas optimization
    error InsufficientBalance(uint256 requested, uint256 available);
    error ExceedsDailyLimit(uint256 requested, uint256 limit, uint256 withdrawn);
    error InvalidAmount(uint256 amount);
    error ZeroAddress();
    error InvalidTokenAddress();

    // State variables
    IERC20 public immutable udinToken;
    mapping(address => uint256) public balances;
    uint256 public totalDeposits;
    uint256 public userCount;

    // Daily withdrawal limits
    uint256 public dailyWithdrawLimit = 1000 * 10**18; // 1000 UDIN per day
    mapping(address => uint256) public dailyWithdrawn;
    mapping(address => uint256) public lastWithdrawDay;

    // Events
    event Deposited(address indexed user, uint256 amount, uint256 timestamp);
    event Withdrawn(address indexed user, uint256 amount, uint256 timestamp);
    event EmergencyWithdrawal(address indexed admin, uint256 amount);
    event WithdrawalLimitUpdated(uint256 oldLimit, uint256 newLimit);

    /**
     * @notice Constructor
     * @param _udinToken Address of the UDIN token contract
     */
    constructor(address _udinToken) Ownable(msg.sender) {
        if (_udinToken == address(0)) revert ZeroAddress();
        udinToken = IERC20(_udinToken);
    }

    /**
     * @notice Deposit UDIN tokens into the bank
     * @param amount Amount of UDIN to deposit
     * @dev User must approve BankContract to spend tokens first
     */
    function deposit(uint256 amount) external nonReentrant whenNotPaused {
        if (amount == 0) revert InvalidAmount(amount);

        // Track if this is a new user
        bool isNewUser = balances[msg.sender] == 0;

        // Transfer tokens from user to bank
        udinToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update state
        balances[msg.sender] += amount;
        totalDeposits += amount;

        if (isNewUser) {
            userCount++;
        }

        emit Deposited(msg.sender, amount, block.timestamp);
    }

    /**
     * @notice Deposit UDIN tokens into the bank on behalf of a user
     * @param user Address of the user to deposit for
     * @param amount Amount of UDIN to deposit
     * @dev Allows contracts (e.g., InvestmentPool) to deposit directly to user's bank account
     */
    function depositFor(address user, uint256 amount) external nonReentrant whenNotPaused {
        if (amount == 0) revert InvalidAmount(amount);
        if (user == address(0)) revert ZeroAddress();

        // Track if this is a new user
        bool isNewUser = balances[user] == 0;

        // Transfer tokens from caller (e.g., InvestmentPool) to bank
        udinToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update state for the user
        balances[user] += amount;
        totalDeposits += amount;

        if (isNewUser) {
            userCount++;
        }

        emit Deposited(user, amount, block.timestamp);
    }

    /**
     * @notice Withdraw UDIN tokens from the bank
     * @param amount Amount of UDIN to withdraw
     * @dev User must have sufficient bank balance and respect daily withdrawal limit
     */
    function withdraw(uint256 amount) external nonReentrant whenNotPaused {
        if (amount == 0) revert InvalidAmount(amount);
        if (balances[msg.sender] < amount) {
            revert InsufficientBalance(amount, balances[msg.sender]);
        }

        // Check daily withdrawal limit
        uint256 currentDay = block.timestamp / 1 days;

        // Reset daily withdrawn if new day
        if (lastWithdrawDay[msg.sender] < currentDay) {
            dailyWithdrawn[msg.sender] = 0;
            lastWithdrawDay[msg.sender] = currentDay;
        }

        // Check if withdrawal exceeds daily limit
        if (dailyWithdrawn[msg.sender] + amount > dailyWithdrawLimit) {
            revert ExceedsDailyLimit(
                amount,
                dailyWithdrawLimit,
                dailyWithdrawn[msg.sender]
            );
        }

        // Update state (CEI pattern)
        balances[msg.sender] -= amount;
        totalDeposits -= amount;
        dailyWithdrawn[msg.sender] += amount;

        // Transfer tokens to user
        udinToken.safeTransfer(msg.sender, amount);

        emit Withdrawn(msg.sender, amount, block.timestamp);
    }

    /**
     * @notice Get user's bank balance
     * @param user Address to query
     * @return User's bank balance
     */
    function getBalance(address user) external view returns (uint256) {
        return balances[user];
    }

    /**
     * @notice Get total deposits across all users
     * @return Total deposits in the bank
     */
    function getTotalDeposits() external view returns (uint256) {
        return totalDeposits;
    }

    /**
     * @notice Check if user has an account
     * @param user Address to check
     * @return True if user has deposited before
     */
    function hasAccount(address user) external view returns (bool) {
        return balances[user] > 0;
    }

    /**
     * @notice Get user's remaining daily withdrawal allowance
     * @param user Address to check
     * @return Remaining amount user can withdraw today
     */
    function getRemainingDailyLimit(address user) external view returns (uint256) {
        uint256 currentDay = block.timestamp / 1 days;

        // If new day, full limit available
        if (lastWithdrawDay[user] < currentDay) {
            return dailyWithdrawLimit;
        }

        // Calculate remaining
        uint256 withdrawn = dailyWithdrawn[user];
        if (withdrawn >= dailyWithdrawLimit) {
            return 0;
        }

        return dailyWithdrawLimit - withdrawn;
    }

    /**
     * @notice Pause deposit and withdrawal operations (owner only)
     * @dev Use in case of emergency
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause deposit and withdrawal operations (owner only)
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @notice Set daily withdrawal limit (owner only)
     * @param _newLimit New daily withdrawal limit in wei
     */
    function setDailyWithdrawLimit(uint256 _newLimit) external onlyOwner {
        if (_newLimit == 0) revert InvalidAmount(_newLimit);

        uint256 oldLimit = dailyWithdrawLimit;
        dailyWithdrawLimit = _newLimit;

        emit WithdrawalLimitUpdated(oldLimit, _newLimit);
    }

    /**
     * @notice Emergency withdraw all tokens (owner only)
     * @dev Only use in case of critical vulnerability
     */
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = udinToken.balanceOf(address(this));
        if (balance == 0) revert InvalidAmount(balance);

        udinToken.safeTransfer(owner(), balance);
        emit EmergencyWithdrawal(msg.sender, balance);
    }
}
