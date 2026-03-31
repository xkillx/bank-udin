// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IInvestmentPool
 * @notice Interface for Bank Udin Investment Pool (Mudarabah model)
 * @dev Defines the core functions and events for profit-sharing investment pool
 */
interface IInvestmentPool {
    // ===== Custom Errors =====

    error InvalidAmount(uint256 amount);
    error InsufficientStake(uint256 requested, uint256 available);
    error NoProfitToClaim();
    error InsufficientBalance(uint256 requested, uint256 available);
    error ZeroAddress();
    error NoStakersInPool();
    error InvalidTokenAddress();

    // ===== Events =====

    /**
     * @notice Emitted when user stakes UDIN tokens
     * @param user Address of the staker
     * @param amount Amount staked
     * @param totalStaked Total staked after this stake
     * @param timestamp Block timestamp
     */
    event Staked(
        address indexed user,
        uint256 amount,
        uint256 totalStaked,
        uint256 timestamp
    );

    /**
     * @notice Emitted when user unstakes UDIN tokens
     * @param user Address of the unstaker
     * @param amount Amount unstaked
     * @param totalStaked Total staked after this unstake
     * @param timestamp Block timestamp
     */
    event Unstaked(
        address indexed user,
        uint256 amount,
        uint256 totalStaked,
        uint256 timestamp
    );

    /**
     * @notice Emitted when unstaked funds are deposited directly to bank
     * @param user Address of the user
     * @param amount Amount deposited to bank
     * @param timestamp Block timestamp
     */
    event DepositedToBank(
        address indexed user,
        uint256 amount,
        uint256 timestamp
    );

    /**
     * @notice Emitted when owner distributes profits to pool
     * @param distributor Address distributing profit (owner)
     * @param amount Total profit distributed
     * @param profitPerShare New profit per share value
     * @param timestamp Block timestamp
     */
    event ProfitDistributed(
        address indexed distributor,
        uint256 amount,
        uint256 profitPerShare,
        uint256 timestamp
    );

    /**
     * @notice Emitted when user claims their profit
     * @param user Address claiming profit
     * @param amount Amount claimed
     * @param totalClaimed Total profit claimed by user
     * @param timestamp Block timestamp
     */
    event ProfitClaimed(
        address indexed user,
        uint256 amount,
        uint256 totalClaimed,
        uint256 timestamp
    );

    // ===== Core Functions =====

    /**
     * @notice Stake UDIN tokens into the investment pool
     * @param amount Amount of UDIN to stake
     * @dev User must approve InvestmentPool to spend tokens first
     * @custom:throws InvalidAmount if amount is below minimum
     */
    function stake(uint256 amount) external;

    /**
     * @notice Unstake UDIN tokens from the investment pool
     * @param amount Amount of UDIN to unstake
     * @param toBank If true, deposit directly to user's bank account
     * @dev Unstaking pending profits are not affected
     * @custom:throws InsufficientStake if amount exceeds staked balance
     */
    function unstake(uint256 amount, bool toBank) external;

    /**
     * @notice Distribute profits to all stakers proportionally
     * @param amount Total profit amount to distribute
     * @dev Only owner can call. Profits distributed based on stake share.
     * @custom:throws NoStakersInPool if no tokens are staked
     */
    function distributeProfit(uint256 amount) external;

    /**
     * @notice Claim allocated profits for the caller
     * @dev Transfers pending profits to caller's wallet
     * @custom:throws NoProfitToClaim if no pending profits
     */
    function claimProfit() external;

    // ===== View Functions =====

    /**
     * @notice Get user's staked amount
     * @param user Address to query
     * @return Amount of UDIN staked by user
     */
    function getStaked(address user) external view returns (uint256);

    /**
     * @notice Get user's pending (unclaimed) profits
     * @param user Address to query
     * @return Amount of pending profits in UDIN
     */
    function getPendingProfit(address user) external view returns (uint256);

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
    );

    /**
     * @notice Get pool statistics
     * @return totalStaked Total UDIN staked in pool
     * @return totalProfitDistributed Total profit ever distributed
     * @return stakerCount Number of unique stakers
     * @return profitPerShare Current profit per share value
     */
    function getPoolStats() external view returns (
        uint256 totalStaked,
        uint256 totalProfitDistributed,
        uint256 stakerCount,
        uint256 profitPerShare
    );

    /**
     * @notice Get the UDIN token address used by pool
     * @return Address of the UDIN token contract
     */
    function getUDINToken() external view returns (address);

    // ===== Admin Functions =====

    /**
     * @notice Pause all staking/unstaking operations
     * @dev Only owner can call
     */
    function pause() external;

    /**
     * @notice Unpause all staking/unstaking operations
     * @dev Only owner can call
     */
    function unpause() external;
}
