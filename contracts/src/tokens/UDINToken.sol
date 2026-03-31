// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title UDINToken
 * @notice Mock stable token for Bank Udin simulation (1 UDIN = 1 USD)
 * @dev Educational token with faucet functionality
 * @custom:security-contact security@bankudin.dev
 */
contract UDINToken is ERC20, Ownable, Pausable {
    // Custom Errors for gas optimization
    error FaucetCooldownNotExpired(uint256 lastClaim, uint256 nextClaimTime);
    error InvalidAmount(uint256 amount);
    error ZeroAddress();
    error ExceedsMaxSupply(uint256 requested, uint256 maxSupply);
    error InvalidFaucetAmount(uint256 amount);
    error FaucetAmountTooHigh(uint256 amount, uint256 maxAllowed);
    error ContractPaused();

    // Faucet configuration
    uint256 public faucetAmount = 100 * 10**18; // 100 UDIN (configurable)
    uint256 public constant FAUCET_COOLDOWN = 24 hours;
    uint256 public constant MAX_FAUCET_AMOUNT = 1000 * 10**18; // Max 1000 UDIN per claim
    uint256 public constant MIN_FAUCET_AMOUNT = 1 * 10**18; // Min 1 UDIN per claim

    // Max supply cap (1 billion UDIN)
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10**18;

    // Faucet tracking
    mapping(address => uint256) public lastFaucetClaim;
    mapping(address => uint256) public claimCount;
    uint256 public totalClaims;

    // Events
    event FaucetClaimed(address indexed user, uint256 amount, uint256 timestamp);
    event FaucetAmountUpdated(uint256 oldAmount, uint256 newAmount);
    event Minting(address indexed to, uint256 amount, uint256 totalSupply);
    event MaxSupplyReached(uint256 totalSupply);

    /**
     * @notice Constructor
     * @dev Initializes token with name, symbol, and mints initial supply to deployer
     */
    constructor() ERC20("UDIN Token", "UDIN") Ownable(msg.sender) {
        // Initial mint to deployer for testing (10,000 UDIN)
        uint256 initialSupply = 10_000 * 10**18;
        _mint(msg.sender, initialSupply);
        emit Minting(msg.sender, initialSupply, totalSupply());
    }

    /**
     * @notice Claim UDIN tokens from faucet
     * @dev Limits claims to faucetAmount every FAUCET_COOLDOWN
     * @custom:throws FaucetCooldownNotExpired if cooldown period has not expired
     * @custom:throws ContractPaused if contract is paused
     */
    function claimFaucet() external whenNotPaused {
        uint256 lastClaim = lastFaucetClaim[msg.sender];

        // Check cooldown
        if (lastClaim != 0 && block.timestamp < lastClaim + FAUCET_COOLDOWN) {
            revert FaucetCooldownNotExpired(lastClaim, lastClaim + FAUCET_COOLDOWN);
        }

        // Update state
        lastFaucetClaim[msg.sender] = block.timestamp;
        claimCount[msg.sender]++;
        totalClaims++;

        // Mint tokens
        _mint(msg.sender, faucetAmount);

        emit FaucetClaimed(msg.sender, faucetAmount, block.timestamp);
    }

    /**
     * @notice Get next available faucet claim time for user
     * @param user Address to check
     * @return Timestamp when user can claim again (0 if eligible now)
     */
    function getNextClaimTime(address user) external view returns (uint256) {
        uint256 lastClaim = lastFaucetClaim[user];
        if (lastClaim == 0) {
            return 0; // First claim allowed
        }
        return lastClaim + FAUCET_COOLDOWN;
    }

    /**
     * @notice Check if user can claim faucet
     * @param user Address to check
     * @return True if user can claim
     */
    function canClaimFaucet(address user) external view returns (bool) {
        uint256 lastClaim = lastFaucetClaim[user];
        return lastClaim == 0 || block.timestamp >= lastClaim + FAUCET_COOLDOWN;
    }

    /**
     * @notice Get comprehensive faucet information for a user
     * @param user Address to query
     * @return lastClaimTime Timestamp of last claim
     * @return nextClaimTime Timestamp when user can claim again
     * @return canClaim Whether user can claim now
     * @return claims Total number of claims by this user
     */
    function getFaucetInfo(address user) external view returns (
        uint256 lastClaimTime,
        uint256 nextClaimTime,
        bool canClaim,
        uint256 claims
    ) {
        lastClaimTime = lastFaucetClaim[user];
        nextClaimTime = lastClaimTime == 0 ? 0 : lastClaimTime + FAUCET_COOLDOWN;
        canClaim = lastClaimTime == 0 || block.timestamp >= nextClaimTime;
        claims = claimCount[user];
    }

    /**
     * @notice Mint tokens (owner only)
     * @dev Respects max supply cap
     * @param to Address to mint to
     * @param amount Amount to mint
     * @custom:throws ZeroAddress if attempting to mint to zero address
     * @custom:throws InvalidAmount if amount is zero
     * @custom:throws ExceedsMaxSupply if minting would exceed max supply
     */
    function mint(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert InvalidAmount(amount);

        // Check max supply
        uint256 newSupply = totalSupply() + amount;
        if (newSupply > MAX_SUPPLY) {
            revert ExceedsMaxSupply(newSupply, MAX_SUPPLY);
        }

        _mint(to, amount);

        // Emit event for tracking
        emit Minting(to, amount, totalSupply());

        // Emit warning if approaching max supply (90% threshold)
        if (totalSupply() >= MAX_SUPPLY * 90 / 100) {
            emit MaxSupplyReached(totalSupply());
        }
    }

    /**
     * @notice Set faucet amount (owner only)
     * @dev Allows adjustment of faucet rewards for testing
     * @param newAmount New faucet amount in wei
     * @custom:throws InvalidFaucetAmount if amount is zero
     * @custom:throws FaucetAmountTooHigh if amount exceeds maximum
     */
    function setFaucetAmount(uint256 newAmount) external onlyOwner {
        if (newAmount == 0) revert InvalidFaucetAmount(newAmount);
        if (newAmount < MIN_FAUCET_AMOUNT) revert InvalidFaucetAmount(newAmount);
        if (newAmount > MAX_FAUCET_AMOUNT) revert FaucetAmountTooHigh(newAmount, MAX_FAUCET_AMOUNT);

        uint256 oldAmount = faucetAmount;
        faucetAmount = newAmount;

        emit FaucetAmountUpdated(oldAmount, newAmount);
    }

    /**
     * @notice Pause token operations (owner only)
     * @dev Stops faucet claims and transfers in case of emergency
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause token operations (owner only)
     * @dev Resumes normal token operations
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @notice Get token statistics
     * @return supply Current total supply
     * @return maxSupply Maximum allowed supply
     * @return claims Total number of faucet claims
     * @return currentFaucetAmount Current faucet reward amount
     */
    function getTokenStats() external view returns (
        uint256 supply,
        uint256 maxSupply,
        uint256 claims,
        uint256 currentFaucetAmount
    ) {
        return (
            totalSupply(),
            MAX_SUPPLY,
            totalClaims,
            faucetAmount
        );
    }

    /**
     * @notice Check if max supply has been reached
     * @return True if total supply equals or exceeds max supply
     */
    function isMaxSupplyReached() external view returns (bool) {
        return totalSupply() >= MAX_SUPPLY;
    }

    /**
     * @notice Get remaining mintable tokens
     * @return Amount of tokens that can still be minted
     */
    function getRemainingSupply() external view returns (uint256) {
        uint256 currentSupply = totalSupply();
        if (currentSupply >= MAX_SUPPLY) {
            return 0;
        }
        return MAX_SUPPLY - currentSupply;
    }

    // Override transfer and transferFrom to respect pause
    function _update(address from, address to, uint256 value) internal override whenNotPaused {
        super._update(from, to, value);
    }
}
