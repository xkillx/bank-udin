// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/tokens/UDINToken.sol";

/**
 * @title UDINTokenTest
 * @notice Test suite for UDINToken contract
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

    function test_InitialState() public view {
        assertEq(udinToken.name(), "UDIN Token");
        assertEq(udinToken.symbol(), "UDIN");
        assertEq(udinToken.owner(), owner);
        assertEq(udinToken.totalSupply(), 10_000 * 10**18);
    }

    function test_FaucetClaim() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 100 * 10**18);
    }

    function test_FaucetCooldown() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        // Try to claim again immediately
        vm.expectRevert("Faucet: Cooldown not expired");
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

    function test_CanClaimFaucet() public {
        assertTrue(udinToken.canClaimFaucet(user1));

        vm.prank(user1);
        udinToken.claimFaucet();

        assertFalse(udinToken.canClaimFaucet(user1));
    }

    function test_MintOwnerOnly() public {
        vm.expectRevert();
        vm.prank(user1);
        udinToken.mint(user1, 100 * 10**18);
    }

    function test_GetNextClaimTime() public {
        uint256 expectedTime = block.timestamp + 24 hours;

        vm.prank(user1);
        udinToken.claimFaucet();

        assertEq(udinToken.getNextClaimTime(user1), expectedTime);
    }

    function test_MintByOwner() public {
        uint256 mintAmount = 1_000 * 10**18;

        udinToken.mint(user1, mintAmount);

        assertEq(udinToken.balanceOf(user1), mintAmount);
        assertEq(udinToken.totalSupply(), 10_000 * 10**18 + mintAmount);
    }

    function test_MultipleUsersClaimFaucet() public {
        vm.prank(user1);
        udinToken.claimFaucet();

        vm.prank(user2);
        udinToken.claimFaucet();

        assertEq(udinToken.balanceOf(user1), 100 * 10**18);
        assertEq(udinToken.balanceOf(user2), 100 * 10**18);
    }
}
