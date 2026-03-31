// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "../interfaces/IInvestmentPool.sol";
import "../interfaces/IBankContract.sol";

/**
 * @title InvestmentPool
 * @notice Bank Udin Investment Pool implementing Mudarabah profit-sharing model
 * @dev Users stake UDIN tokens and receive proportional profit shares
 * @custom:security-contact security@bankudin.dev
 *
 * ## Mudarabah Principle
 * This contract implements Islamic finance's Mudarabah model where:
 * - Users provide capital (stake UDIN tokens)
 * - Profits are distributed proportionally based on stake share
 * - No fixed interest (riba) - returns are profit-based only
 * - All operations are transparent and on-chain
 *
 * ## Profit Distribution Algorithm
 * When profit is distributed:
 *   profitPerShare += (profitAmount * PROFIT_PRECISION) / totalStaked
 *
 * User's pending profit:
 *   pendingProfit = (userStake * profitPerShare) / PROFIT_PRECISION - userRewardPaid[user]
 */
contract InvestmentPool is IInvestmentPool, Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ===== Constants =====

    /// @notice Minimum stake amount (1 UDIN)
    uint256 public constant MIN_STAKE = 1 * 10**18;

    /// @notice Maximum stake amount per user (100,000 UDIN)
    uint256 public constant MAX_STAKE = 100_000 * 10**18;

    /// @notice Precision for profit calculations (18 decimals)
    uint256 public constant PROFIT_PRECISION = 1e18;

    // ===== State Variables =====

    /// @notice UDIN token contract
    IERC20 public immutable udinToken;

    /// @notice Bank contract for direct deposits
    IBankContract public immutable bankContract;

    /// @notice Total UDIN staked in the pool
    uint256 public totalStaked;

    /// @notice Total profit distributed since contract deployment
    uint256 public totalProfitDistributed;

    /// @notice Accumulated profit per share (scaled by PROFIT_PRECISION)
    uint256 public profitPerShare;

    /// @notice User's staked amount
    mapping(address => uint256) public userStakes;

    /// @notice Profit per share already paid to user (for tracking)
    mapping(address => uint256) public userRewardPaid;

    /// @notice User's stake snapshot when profit was last updated
    mapping(address => uint256) public userStakeSnapshot;

    /// @notice Total profit claimed by user
    mapping(address => uint256) public totalProfitClaimed;

    /// @notice Number of unique stakers
    uint256 public stakerCount;

    // ===== Constructor =====

    /**
     * @notice Constructor
     * @param _udinToken Address of the UDIN token contract
     * @param _bankContract Address of the Bank contract for direct deposits
     */
    constructor(address _udinToken, address _bankContract) Ownable(msg.sender) {
        if (_udinToken == address(0)) revert ZeroAddress();
        if (_bankContract == address(0)) revert ZeroAddress();
        udinToken = IERC20(_udinToken);
        bankContract = IBankContract(_bankContract);
    }

    // ===== Core Functions =====

    /**
     * @notice Stake UDIN tokens into the investment pool
     * @param amount Amount of UDIN to stake
     * @dev User must approve InvestmentPool to spend tokens first
     * @custom:throws InvalidAmount if amount is below MIN_STAKE or above MAX_STAKE
     *
     * ## Process
     * 1. Validate amount is within bounds
     * 2. Transfer tokens from user to pool
     * 3. Update user's stake and snapshot
     * 4. Track if this is a new staker
     *
     * Note: userRewardPaid is NOT updated during stake to preserve pending profits
     */
    function stake(uint256 amount) external nonReentrant whenNotPaused {
        // Validate amount
        if (amount < MIN_STAKE || amount > MAX_STAKE) {
            revert InvalidAmount(amount);
        }

        // Track if this is a new staker
        bool isNewStaker = userStakes[msg.sender] == 0;

        // Transfer tokens from user to pool
        udinToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update state (Checks-Effects-Interactions pattern)
        userStakes[msg.sender] += amount;

        // Update snapshot to new stake amount for existing stakers
        // For new stakers, snapshot will be initialized below
        if (!isNewStaker) {
            // For existing stakers, preserve any pending profit before updating snapshot
            uint256 currentSnapshot = userStakeSnapshot[msg.sender];
            uint256 newSnapshot = userStakes[msg.sender];

            // Calculate profit earned at old snapshot
            uint256 profitAtOldSnapshot = (currentSnapshot * profitPerShare) / PROFIT_PRECISION;

            // Update userRewardPaid to preserve profit earned so far
            if (profitAtOldSnapshot > userRewardPaid[msg.sender]) {
                userRewardPaid[msg.sender] = profitAtOldSnapshot;
            }

            // Update snapshot to new stake
            userStakeSnapshot[msg.sender] = newSnapshot;
        } else {
            // Initialize snapshot for new staker
            userStakeSnapshot[msg.sender] = userStakes[msg.sender];
            // userRewardPaid is already 0 for new stakers
        }

        totalStaked += amount;

        if (isNewStaker) {
            stakerCount++;
        }

        emit Staked(msg.sender, amount, totalStaked, block.timestamp);
    }

    /**
     * @notice Unstake UDIN tokens from the investment pool
     * @param amount Amount of UDIN to unstake
     * @param toBank If true, deposit directly to user's bank account
     * @dev Unstaking does not affect pending profits
     * @custom:throws InsufficientStake if amount exceeds staked balance
     *
     * ## Process
     * 1. Validate amount
     * 2. Update user's stake and total staked
     * 3. Check if user has fully unstaked
     * 4. If toBank is true, deposit directly to bank; otherwise transfer to wallet
     *
     * Note: Snapshot and userRewardPaid are NOT updated during unstake
     * to preserve profit entitlement until user actually claims
     */
    function unstake(uint256 amount, bool toBank) external nonReentrant whenNotPaused {
        // Validate amount
        if (amount == 0) revert InvalidAmount(amount);
        if (userStakes[msg.sender] < amount) {
            revert InsufficientStake(amount, userStakes[msg.sender]);
        }

        // Update state (CEI pattern - Effects before Interactions for safety)
        userStakes[msg.sender] -= amount;
        totalStaked -= amount;

        // Check if user has fully unstaked
        bool isFullyUnstaked = userStakes[msg.sender] == 0;
        if (isFullyUnstaked) {
            stakerCount--;
            // Note: Keep snapshot and userRewardPaid unchanged
            // User can still claim their profit entitlement
        }

        // Transfer tokens to user's chosen destination
        if (toBank) {
            // Approve bank contract to spend UDIN
            udinToken.safeApprove(address(bankContract), amount);

            // Deposit directly to user's bank account
            bankContract.depositFor(msg.sender, amount);

            emit Unstaked(msg.sender, amount, totalStaked, block.timestamp);
            emit DepositedToBank(msg.sender, amount, block.timestamp);
        } else {
            // Transfer to user's wallet
            udinToken.safeTransfer(msg.sender, amount);

            emit Unstaked(msg.sender, amount, totalStaked, block.timestamp);
        }
    }

    /**
     * @notice Distribute profits to all stakers proportionally
     * @param amount Total profit amount to distribute
     * @dev Only owner can call. Profits distributed based on stake share.
     * @custom:throws NoStakersInPool if no tokens are staked
     * @custom:throws InvalidAmount if amount is zero
     *
     * ## Process
     * 1. Validate there are stakers
     * 2. Transfer profit tokens from owner to pool
     * 3. Update profitPerShare accumulator
     *
     * Each staker's profit share is calculated when they call claimProfit()
     */
    function distributeProfit(uint256 amount) external onlyOwner nonReentrant {
        // Validate state
        if (totalStaked == 0) revert NoStakersInPool();
        if (amount == 0) revert InvalidAmount(amount);

        // Transfer profit tokens from owner to pool
        udinToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update profit per share
        // Formula: profitPerShare += (amount * PROFIT_PRECISION) / totalStaked
        uint256 profitToAdd = (amount * PROFIT_PRECISION) / totalStaked;
        profitPerShare += profitToAdd;

        // Update statistics
        totalProfitDistributed += amount;

        emit ProfitDistributed(msg.sender, amount, profitPerShare, block.timestamp);
    }

    /**
     * @notice Claim allocated profits for the caller
     * @dev Transfers pending profits to caller's wallet
     * @custom:throws NoProfitToClaim if no pending profits
     *
     * ## Process
     * 1. Calculate pending profit
     * 2. Update userRewardPaid
     * 3. Transfer profit tokens to user
     * 4. Update totalProfitClaimed
     */
    function claimProfit() external nonReentrant {
        // Calculate pending profit
        uint256 pendingProfit = _calculatePendingProfit(msg.sender);

        if (pendingProfit == 0) revert NoProfitToClaim();

        // Update user's reward paid to current level
        uint256 userTotalProfit = (userStakeSnapshot[msg.sender] * profitPerShare) / PROFIT_PRECISION;
        userRewardPaid[msg.sender] = userTotalProfit;

        // Update total claimed
        totalProfitClaimed[msg.sender] += pendingProfit;

        // Transfer profit to user
        udinToken.safeTransfer(msg.sender, pendingProfit);

        emit ProfitClaimed(msg.sender, pendingProfit, totalProfitClaimed[msg.sender], block.timestamp);
    }

    // ===== View Functions =====

    /**
     * @notice Get user's staked amount
     * @param user Address to query
     * @return Amount of UDIN staked by user
     */
    function getStaked(address user) external view returns (uint256) {
        return userStakes[user];
    }

    /**
     * @notice Get user's pending (unclaimed) profits
     * @param user Address to query
     * @return Amount of pending profits in UDIN
     */
    function getPendingProfit(address user) external view returns (uint256) {
        return _calculatePendingProfit(user);
    }

    /**
     * @notice Get comprehensive stake information for a user
     * @param user Address to query
     * @return staked Amount staked by user
     * @return pendingProfit Unclaimed profits
     * @return totalClaimed Total profits claimed by user
     */
    function getStakeInfo(address user) external view returns (
        uint256 staked,
        uint256 pendingProfit,
        uint256 totalClaimed
    ) {
        staked = userStakes[user];
        pendingProfit = _calculatePendingProfit(user);
        totalClaimed = totalProfitClaimed[user];
    }

    /**
     * @notice Get pool statistics
     * @return totalStaked_ Total UDIN staked in pool
     * @return totalProfitDistributed_ Total profit ever distributed
     * @return stakerCount_ Number of unique stakers
     * @return profitPerShare_ Current profit per share value
     */
    function getPoolStats() external view returns (
        uint256 totalStaked_,
        uint256 totalProfitDistributed_,
        uint256 stakerCount_,
        uint256 profitPerShare_
    ) {
        return (totalStaked, totalProfitDistributed, stakerCount, profitPerShare);
    }

    /**
     * @notice Get the UDIN token address used by pool
     * @return Address of the UDIN token contract
     */
    function getUDINToken() external view returns (address) {
        return address(udinToken);
    }

    // ===== Admin Functions =====

    /**
     * @notice Pause all staking/unstaking operations
     * @dev Only owner can call. Use in case of emergency.
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause all staking/unstaking operations
     * @dev Only owner can call
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ===== Internal Functions =====

    /**
     * @notice Calculate user's pending profit
     * @param user Address to calculate for
     * @return Pending profit amount
     * @dev Formula: (snapshot * profitPerShare / PRECISION) - userRewardPaid[user]
     * Uses stake snapshot to ensure profit is calculated based on stake when profit was distributed
     */
    function _calculatePendingProfit(address user) internal view returns (uint256) {
        if (userStakeSnapshot[user] == 0) {
            return 0;
        }

        uint256 userTotalProfit = (userStakeSnapshot[user] * profitPerShare) / PROFIT_PRECISION;

        if (userTotalProfit <= userRewardPaid[user]) {
            return 0;
        }

        return userTotalProfit - userRewardPaid[user];
    }
}
