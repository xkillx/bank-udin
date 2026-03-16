// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/token/ERC20/ERC20.sol";
import "@openzeppelin/access/Ownable.sol";

/**
 * @title UDINToken
 * @notice Mock stable token for Bank Udin simulation (1 UDIN = 1 USD)
 * @dev Educational token with faucet functionality
 */
contract UDINToken is ERC20, Ownable {
    // Faucet configuration
    uint256 public constant FAUCET_AMOUNT = 100 * 10**18; // 100 UDIN
    uint256 public constant FAUCET_COOLDOWN = 24 hours;

    mapping(address => uint256) public lastFaucetClaim;

    event FaucetClaimed(address indexed user, uint256 amount, uint256 timestamp);

    constructor() ERC20("UDIN Token", "UDIN") Ownable(msg.sender) {
        // Initial mint to deployer for testing
        _mint(msg.sender, 10_000 * 10**18); // 10,000 UDIN
    }

    /**
     * @notice Claim UDIN tokens from faucet
     * @dev Limits claims to FAUCET_AMOUNT every FAUCET_COOLDOWN
     */
    function claimFaucet() external {
        uint256 lastClaim = lastFaucetClaim[msg.sender];

        // Allow first-time claim (lastClaim == 0) or after cooldown period
        require(
            lastClaim == 0 || block.timestamp >= lastClaim + FAUCET_COOLDOWN,
            "Faucet: Cooldown not expired"
        );

        lastFaucetClaim[msg.sender] = block.timestamp;
        _mint(msg.sender, FAUCET_AMOUNT);

        emit FaucetClaimed(msg.sender, FAUCET_AMOUNT, block.timestamp);
    }

    /**
     * @notice Get next available faucet claim time for user
     * @param user Address to check
     * @return Timestamp when user can claim again
     */
    function getNextClaimTime(address user) external view returns (uint256) {
        return lastFaucetClaim[user] + FAUCET_COOLDOWN;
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
     * @notice Mint tokens (owner only for testing)
     * @param to Address to mint to
     * @param amount Amount to mint
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
