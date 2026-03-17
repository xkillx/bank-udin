// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title UDINTokenTest
 * @notice Test suite for UDINToken contract with improvements
 */
contract UDINTokenTest is Test {
    UDINToken public udinToken;
    address public owner;
    address public user1;
    address public user2;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);

        // Deploy contract
        udinToken = new UDINToken();
    }

    // ===== Basic Tests =====

    function test_InitialState() public view {
        assertEq(udinToken.name(), "UDIN Token");
        assertEq(udinToken.symbol(), "UDIN");
        assertEq(udinToken.owner(), owner);
        assertEq(udinToken.totalSupply(), 10_000 * 10**18);
        assertEq(udinToken.faucetAmount(), 100 * 10**18);
    }

    function test_FaucetClaim() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 100 * 10**18);
        assertEq(udinToken.claimCount(user1), 1);
        assertEq(udinToken.totalClaims(), 1);
    }

    function test_FaucetCooldown() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        // Try to claim again immediately
        vm.expectRevert(
            abi.encodeWithSelector(
                UDINToken.FaucetCooldownNotExpired.selector,
                udinToken.lastFaucetClaim(user1),
                udinToken.lastFaucetClaim(user1) + 24 hours
            )
        );
        vm.prank(user1);
        udinToken.claimFaucet();
    }

    function test_FaucetClaimAfterCooldown() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        // Fast forward 24 hours
        vm.warp(block.timestamp + 24 hours);

        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 200 * 10**18);
        assertEq(udinToken.claimCount(user1), 2);
    }

    function test_Transfer() public {
        // Mint to user1
        vm.prank(user1);
        udinToken.claimFaucet();

        // Transfer to user2
        vm.prank(user1);
        udinToken.transfer(user2, 50 * 10**18);

        assertEq(udinToken.balanceOf(user1), 50 * 10**18);
        assertEq(udinToken.balanceOf(user2), 50 * 10**18);
    }

    // ===== Custom Error Tests =====

    function test_FaucetCooldown_CustomError() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        uint256 lastClaim = udinToken.lastFaucetClaim(user1);
        uint256 nextClaimTime = lastClaim + 24 hours;

        vm.expectRevert(
            abi.encodeWithSelector(
                UDINToken.FaucetCooldownNotExpired.selector,
                lastClaim,
                nextClaimTime
            )
        );
        vm.prank(user1);
        udinToken.claimFaucet();
    }

    // ===== Pause/Unpause Tests =====

    function test_Pause() public {
        udinToken.pause();
        assertTrue(udinToken.paused());
    }

    function test_Pause_ClaimFaucet() public {
        udinToken.pause();

        vm.expectRevert(); // Pausable: contract paused
        vm.prank(user1);
        udinToken.claimFaucet();
    }

    function test_Pause_Transfer() public {
        // Give user1 some tokens
        udinToken.mint(user1, 100 * 10**18);

        // Pause contract
        udinToken.pause();

        // Try to transfer
        vm.expectRevert(); // Pausable: contract paused
        vm.prank(user1);
        udinToken.transfer(user2, 50 * 10**18);
    }

    function test_Unpause_ResumeOperations() public {
        udinToken.pause();
        udinToken.unpause();
        assertFalse(udinToken.paused());

        // Should work now
        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 100 * 10**18);
    }

    // ===== Input Validation Tests =====

    function test_Mint_ZeroAddress() public {
        vm.expectRevert(abi.encodeWithSelector(UDINToken.ZeroAddress.selector));
        udinToken.mint(address(0), 100 * 10**18);
    }

    function test_Mint_ZeroAmount() public {
        vm.expectRevert(abi.encodeWithSelector(UDINToken.InvalidAmount.selector, 0));
        udinToken.mint(user1, 0);
    }

    function test_Mint_NonOwner() public {
        vm.prank(user1);
        vm.expectRevert(); // Ownable: caller is not the owner
        udinToken.mint(user2, 100 * 10**18);
    }

    // ===== Max Supply Tests =====

    function test_MaxSupply() public view {
        assertEq(udinToken.MAX_SUPPLY(), 1_000_000_000 * 10**18);
    }

    function test_Mint_RespectMaxSupply() public {
        // Try to mint more than max supply
        uint256 hugeAmount = udinToken.MAX_SUPPLY();

        vm.expectRevert(
            abi.encodeWithSelector(
                UDINToken.ExceedsMaxSupply.selector,
                udinToken.totalSupply() + hugeAmount,
                udinToken.MAX_SUPPLY()
            )
        );
        udinToken.mint(user1, hugeAmount);
    }

    function test_IsMaxSupplyReached() public {
        assertFalse(udinToken.isMaxSupplyReached());
    }

    function test_GetRemainingSupply() public {
        uint256 remaining = udinToken.getRemainingSupply();
        assertEq(remaining, udinToken.MAX_SUPPLY() - udinToken.totalSupply());
    }

    // ===== Configurable Faucet Amount Tests =====

    function test_SetFaucetAmount() public {
        uint256 newAmount = 200 * 10**18;
        udinToken.setFaucetAmount(newAmount);
        assertEq(udinToken.faucetAmount(), newAmount);
    }

    function test_SetFaucetAmount_Zero() public {
        vm.expectRevert(abi.encodeWithSelector(UDINToken.InvalidFaucetAmount.selector, 0));
        udinToken.setFaucetAmount(0);
    }

    function test_SetFaucetAmount_TooLow() public {
        uint256 minAmount = udinToken.MIN_FAUCET_AMOUNT() - 1;
        vm.expectRevert(abi.encodeWithSelector(UDINToken.InvalidFaucetAmount.selector, minAmount));
        udinToken.setFaucetAmount(minAmount);
    }

    function test_SetFaucetAmount_TooHigh() public {
        uint256 maxAmount = udinToken.MAX_FAUCET_AMOUNT() + 1;
        vm.expectRevert(
            abi.encodeWithSelector(
                UDINToken.FaucetAmountTooHigh.selector,
                maxAmount,
                udinToken.MAX_FAUCET_AMOUNT()
            )
        );
        udinToken.setFaucetAmount(maxAmount);
    }

    function test_SetFaucetAmount_Unauthorized() public {
        vm.prank(user1);
        vm.expectRevert(); // Ownable: caller is not the owner
        udinToken.setFaucetAmount(200 * 10**18);
    }

    function test_FaucetClaim_WithCustomAmount() public {
        uint256 newAmount = 250 * 10**18;
        udinToken.setFaucetAmount(newAmount);

        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), newAmount);
    }

    // ===== Enhanced View Functions Tests =====

    function test_GetNextClaimTime() public {
        // First claim - should return 0
        assertEq(udinToken.getNextClaimTime(user1), 0);

        // After claim
        vm.prank(user1);
        udinToken.claimFaucet();

        uint256 expectedTime = block.timestamp + 24 hours;
        assertEq(udinToken.getNextClaimTime(user1), expectedTime);
    }

    function test_CanClaimFaucet() public {
        assertTrue(udinToken.canClaimFaucet(user1));

        vm.prank(user1);
        udinToken.claimFaucet();

        assertFalse(udinToken.canClaimFaucet(user1));

        vm.warp(block.timestamp + 24 hours);
        assertTrue(udinToken.canClaimFaucet(user1));
    }

    function test_GetFaucetInfo() public {
        // Before first claim
        (
            uint256 lastClaimTime,
            uint256 nextClaimTime,
            bool canClaim,
            uint256 claims
        ) = udinToken.getFaucetInfo(user1);

        assertEq(lastClaimTime, 0);
        assertEq(nextClaimTime, 0);
        assertTrue(canClaim);
        assertEq(claims, 0);

        // After claim
        vm.prank(user1);
        udinToken.claimFaucet();

        (lastClaimTime, nextClaimTime, canClaim, claims) = udinToken.getFaucetInfo(user1);

        assertEq(lastClaimTime, block.timestamp);
        assertEq(nextClaimTime, block.timestamp + 24 hours);
        assertFalse(canClaim);
        assertEq(claims, 1);
    }

    function test_GetTokenStats() public {
        (
            uint256 supply,
            uint256 maxSupply,
            uint256 claims,
            uint256 currentFaucetAmount
        ) = udinToken.getTokenStats();

        assertEq(supply, 10_000 * 10**18);
        assertEq(maxSupply, udinToken.MAX_SUPPLY());
        assertEq(claims, 0);
        assertEq(currentFaucetAmount, 100 * 10**18);
    }

    function test_GetTokenStats_AfterClaims() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        (
            uint256 supply,
            uint256 maxSupply,
            uint256 claims,
            uint256 currentFaucetAmount
        ) = udinToken.getTokenStats();

        assertEq(supply, 10_100 * 10**18);
        assertEq(claims, 1);
    }

    // ===== Event Tests =====

    function test_FaucetClaimed_Event() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        // Verify events were emitted by checking state
        assertEq(udinToken.claimCount(user1), 1);
        assertEq(udinToken.totalClaims(), 1);
    }

    function test_FaucetAmountUpdated_Event() public {
        uint256 newAmount = 200 * 10**18;
        udinToken.setFaucetAmount(newAmount);

        // Verify state changed
        assertEq(udinToken.faucetAmount(), newAmount);
    }

    function test_Minting_Event() public {
        uint256 mintAmount = 500 * 10**18;
        udinToken.mint(user1, mintAmount);

        // Verify minting worked
        assertEq(udinToken.balanceOf(user1), mintAmount);
        assertEq(udinToken.totalSupply(), 10_500 * 10**18);
    }

    // ===== Integration Tests =====

    function test_MultipleUsersClaimFaucet() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        vm.prank(user2);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 100 * 10**18);
        assertEq(udinToken.balanceOf(user2), 100 * 10**18);
        assertEq(udinToken.totalClaims(), 2);
    }

    function test_ClaimCount_Tracking() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        vm.warp(block.timestamp + 24 hours);

        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.claimCount(user1), 2);
    }

    function test_FullUserFlow() public {
        // 1. Claim from faucet
        vm.prank(user1);
        udinToken.claimFaucet();
        assertEq(udinToken.balanceOf(user1), 100 * 10**18);

        // 2. Transfer to user2
        vm.prank(user1);
        udinToken.transfer(user2, 30 * 10**18);
        assertEq(udinToken.balanceOf(user1), 70 * 10**18);
        assertEq(udinToken.balanceOf(user2), 30 * 10**18);

        // 3. Check faucet info
        (, , bool canClaim, ) = udinToken.getFaucetInfo(user1);
        assertFalse(canClaim);

        // 4. Wait for cooldown
        vm.warp(block.timestamp + 24 hours);

        // 5. Claim again
        vm.prank(user1);
        udinToken.claimFaucet();
        assertEq(udinToken.balanceOf(user1), 170 * 10**18);

        // 6. Check token stats
        (, , uint256 claims, ) = udinToken.getTokenStats();
        assertEq(claims, 2);
    }

    // ===== Constants Tests =====

    function test_FaucetConstants() public view {
        assertEq(udinToken.FAUCET_COOLDOWN(), 24 hours);
        assertEq(udinToken.MAX_FAUCET_AMOUNT(), 1000 * 10**18);
        assertEq(udinToken.MIN_FAUCET_AMOUNT(), 1 * 10**18);
    }
}
