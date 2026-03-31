import { inject, Injectable, signal } from '@angular/core';
import { BrowserProvider, Contract, formatUnits, parseUnits, ethers } from 'ethers';
import { environment } from '../../../../environments/environment';
import { Web3Service } from './web3.service';
import type {
  UDINTokenContract,
  BankContract,
  InvestmentPoolContract,
  ContractAddresses,
} from './contracts.interface';

@Injectable({
  providedIn: 'root',
})
export class ContractsService {
  private web3Service = inject(Web3Service);

  private udinTokenContract: Contract | null = null;
  private bankContract: Contract | null = null;
  private investmentPoolContract: Contract | null = null;

  // Loading states
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  // Polygon Amoy requires minimum 25 gwei gas price
  private readonly POLYGON_AMOY_MIN_GWEI = 25;
  private readonly POLYGON_AMOY_GAS_PRICE = ethers.parseUnits(this.POLYGON_AMOY_MIN_GWEI.toString(), 'gwei');

  constructor() {
    this.initializeContracts();
  }

  /**
   * Initialize contract instances
   */
  private async initializeContracts(): Promise<void> {
    const provider = this.web3Service.getProvider();
    if (!provider) {
      console.warn('No provider available, contracts not initialized');
      return;
    }

    try {
      // Load ABI files
      const [
        udinTokenABI,
        bankABI,
        investmentPoolABI,
      ] = await Promise.all([
        fetch('/contracts-abi/UDINToken.json').then(res => res.json()),
        fetch('/contracts-abi/Bank.json').then(res => res.json()),
        fetch('/contracts-abi/InvestmentPool.json').then(res => res.json()),
      ]);

      const signer = await provider.getSigner();

      // Initialize contract instances
      this.udinTokenContract = new Contract(
        environment.contracts.udinToken,
        udinTokenABI,
        signer
      );

      this.bankContract = new Contract(
        environment.contracts.bank,
        bankABI,
        signer
      );

      this.investmentPoolContract = new Contract(
        environment.contracts.investmentPool,
        investmentPoolABI,
        signer
      );
    } catch (error) {
      console.error('Error initializing contracts:', error);
      this.error.set('Failed to initialize contracts');
    }
  }

  /**
   * Get transaction overrides for Polygon Amoy (ensures minimum gas price)
   * Uses legacy gasPrice instead of EIP-1559 to avoid gas tip cap issues
   */
  private async getTxOverrides(): Promise<any> {
    // Polygon Amoy requires minimum 25 gwei
    // Use legacy gasPrice instead of EIP-1559 to avoid "gas tip cap" errors
    return {
      gasPrice: this.POLYGON_AMOY_GAS_PRICE,
    };
  }

  // ==================== UDIN Token Methods ====================

  /**
   * Claim UDIN tokens from faucet
   */
  async claimFromFaucet(): Promise<void> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const tx = await (this.udinTokenContract as any).claimFaucet();
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Failed to claim from faucet');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Claim UDIN tokens from faucet and return transaction
   */
  async claimFromFaucetTx(): Promise<any> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    const txOverrides = await this.getTxOverrides();
    return await (this.udinTokenContract as any).claimFaucet(txOverrides);
  }

  /**
   * Check if user can claim from faucet
   */
  async canClaimFaucet(address: string): Promise<boolean> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      return await this.udinTokenContract['canClaimFaucet'](address);
    } catch (error) {
      console.error('Error checking faucet eligibility:', error);
      return false;
    }
  }

  /**
   * Get comprehensive faucet information
   */
  async getFaucetInfo(address: string): Promise<{
    lastClaimTime: number;
    nextClaimTime: number;
    canClaim: boolean;
    claims: number;
  }> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      const info = await this.udinTokenContract['getFaucetInfo'](address);
      return {
        lastClaimTime: Number(info.lastClaimTime),
        nextClaimTime: Number(info.nextClaimTime),
        canClaim: info.canClaim,
        claims: Number(info.claims),
      };
    } catch (error) {
      console.error('Error getting faucet info:', error);
      return {
        lastClaimTime: 0,
        nextClaimTime: 0,
        canClaim: true,
        claims: 0,
      };
    }
  }

  /**
   * Get next claim timestamp
   */
  async getNextClaimTime(address: string): Promise<number> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      const timestamp = await this.udinTokenContract['getNextClaimTime'](address);
      return Number(timestamp);
    } catch (error) {
      console.error('Error getting next claim time:', error);
      return 0;
    }
  }

  /**
   * Get UDIN token balance
   */
  async getTokenBalance(address: string): Promise<string> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      const balance = await (this.udinTokenContract as any).balanceOf(address);
      return formatUnits(balance, 18);
    } catch (error) {
      console.error('Error getting token balance:', error);
      return '0';
    }
  }

  /**
   * Transfer UDIN tokens
   */
  async transferTokens(to: string, amount: string): Promise<void> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const tx = await (this.udinTokenContract as any).transfer(to, amountWei);
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Transfer failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Approve tokens for spending
   */
  async approveTokens(spender: string, amount: string): Promise<void> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const tx = await (this.udinTokenContract as any).approve(spender, amountWei);
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Approval failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  // ==================== Bank Methods ====================

  /**
   * Deposit UDIN to Bank contract
   */
  async depositToBank(amount: string): Promise<void> {
    if (!this.bankContract || !this.udinTokenContract) {
      throw new Error('Contracts not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      // First approve the bank contract to spend tokens
      const amountWei = parseUnits(amount, 18);
      const bankAddress = environment.contracts.bank;

      const approveTx = await (this.udinTokenContract as any).approve(bankAddress, amountWei);
      await approveTx.wait();

      // Then deposit
      const depositTx = await (this.bankContract as any).deposit(amountWei);
      await depositTx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Deposit failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Withdraw UDIN from Bank contract
   */
  async withdrawFromBank(amount: string): Promise<void> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const tx = await (this.bankContract as any).withdraw(amountWei);
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Withdrawal failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Get bank balance
   */
  async getBankBalance(address: string): Promise<string> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    try {
      const balance = await (this.bankContract as any).getBalance(address);
      return formatUnits(balance, 18);
    } catch (error) {
      console.error('Error getting bank balance:', error);
      return '0';
    }
  }

  /**
   * Get daily withdrawn amount
   */
  async getDailyWithdrawn(address: string): Promise<string> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    try {
      const amount = await (this.bankContract as any).getDailyWithdrawn(address);
      return formatUnits(amount, 18);
    } catch (error) {
      console.error('Error getting daily withdrawn:', error);
      return '0';
    }
  }

  /**
   * Get remaining daily withdrawal limit
   */
  async getRemainingDailyLimit(address: string): Promise<string> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    try {
      const limit = await (this.bankContract as any).getRemainingDailyLimit(address);
      return formatUnits(limit, 18);
    } catch (error: any) {
      console.error('Error getting remaining daily limit:', error);
      return '1000'; // Default to full limit
    }
  }

  /**
   * Check if BankContract is approved to spend UDIN
   */
  async checkBankApproval(userAddress: string): Promise<boolean> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      const bankAddress = environment.contracts.bank;
      const allowance = await (this.udinTokenContract as any).allowance(
        userAddress,
        bankAddress
      );
      return allowance > 0;
    } catch (error: any) {
      console.error('Error checking bank approval:', error);
      return false;
    }
  }

  /**
   * Approve BankContract to spend UDIN (with max amount)
   */
  async approveBankContract(): Promise<string> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const bankAddress = environment.contracts.bank;
      // Approve max amount (2^256 - 1)
      const maxAmount = '0x' + 'f'.repeat(64);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.udinTokenContract as any).approve(bankAddress, maxAmount, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Approval failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Deposit UDIN into bank (returns txHash)
   */
  async deposit(amount: string): Promise<string> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.bankContract as any).deposit(amountWei, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Deposit failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Withdraw UDIN from bank (returns txHash)
   */
  async withdraw(amount: string): Promise<string> {
    if (!this.bankContract) {
      throw new Error('Bank contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.bankContract as any).withdraw(amountWei, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Withdrawal failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  // ==================== Investment Pool Methods ====================

  /**
   * Stake UDIN in investment pool
   */
  async stakeTokens(amount: string): Promise<void> {
    if (!this.investmentPoolContract || !this.udinTokenContract) {
      throw new Error('Contracts not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      // First approve the pool contract to spend tokens
      const amountWei = parseUnits(amount, 18);
      const poolAddress = environment.contracts.investmentPool;

      const approveTx = await (this.udinTokenContract as any).approve(poolAddress, amountWei);
      await approveTx.wait();

      // Then stake
      const stakeTx = await (this.investmentPoolContract as any).stake(amountWei);
      await stakeTx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Staking failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Unstake UDIN from investment pool
   */
  async unstakeTokens(amount: string): Promise<void> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const tx = await (this.investmentPoolContract as any).unstake(amountWei);
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Unstaking failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Claim profits from investment pool
   */
  async claimProfits(): Promise<void> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const tx = await (this.investmentPoolContract as any).claimProfit();
      await tx.wait();
    } catch (error: any) {
      this.error.set(error.message || 'Claim failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Get staked amount
   */
  async getStakedAmount(address: string): Promise<string> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    try {
      const amount = await (this.investmentPoolContract as any).getStaked(address);
      return formatUnits(amount, 18);
    } catch (error) {
      console.error('Error getting staked amount:', error);
      return '0';
    }
  }

  /**
   * Get available profits
   */
  async getAvailableProfits(address: string): Promise<string> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    try {
      const profit = await (this.investmentPoolContract as any).getPendingProfit(address);
      return formatUnits(profit, 18);
    } catch (error) {
      console.error('Error getting profits:', error);
      return '0';
    }
  }

  /**
   * Get pool share percentage
   */
  async getPoolShare(address: string): Promise<number> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    try {
      // Get user's staked amount and total pool stats
      const [userStaked, poolStats] = await Promise.all([
        (this.investmentPoolContract as any).getStaked(address),
        (this.investmentPoolContract as any).getPoolStats()
      ]);

      const userStakedAmount = parseFloat(formatUnits(userStaked, 18));
      const totalStaked = parseFloat(formatUnits(poolStats[0], 18));

      if (totalStaked === 0) return 0;

      return (userStakedAmount / totalStaked) * 100;
    } catch (error) {
      console.error('Error getting pool share:', error);
      return 0;
    }
  }

  /**
   * Get total pool statistics
   */
  async getPoolStats(): Promise<{
    totalStaked: string;
    totalProfit: string;
  }> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    try {
      const stats = await (this.investmentPoolContract as any).getPoolStats();

      return {
        totalStaked: formatUnits(stats[0], 18), // totalStaked
        totalProfit: formatUnits(stats[1], 18), // totalProfitDistributed
      };
    } catch (error) {
      console.error('Error getting pool stats:', error);
      return {
        totalStaked: '0',
        totalProfit: '0',
      };
    }
  }

  /**
   * Check if InvestmentPool is approved to spend UDIN
   */
  async checkPoolApproval(userAddress: string): Promise<boolean> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    try {
      const poolAddress = environment.contracts.investmentPool;
      const allowance = await (this.udinTokenContract as any).allowance(
        userAddress,
        poolAddress
      );
      return allowance > 0;
    } catch (error: any) {
      console.error('Error checking pool approval:', error);
      return false;
    }
  }

  /**
   * Approve InvestmentPool to spend UDIN (with max amount)
   */
  async approvePoolContract(): Promise<string> {
    if (!this.udinTokenContract) {
      throw new Error('Token contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const poolAddress = environment.contracts.investmentPool;
      // Approve max amount (2^256 - 1)
      const maxAmount = '0x' + 'f'.repeat(64);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.udinTokenContract as any).approve(poolAddress, maxAmount, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Approval failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Stake UDIN in investment pool (returns txHash)
   */
  async stake(amount: string): Promise<string> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.investmentPoolContract as any).stake(amountWei, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Stake failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Unstake UDIN from investment pool (returns txHash)
   */
  async unstake(amount: string): Promise<string> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const amountWei = parseUnits(amount, 18);
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.investmentPoolContract as any).unstake(amountWei, txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Unstake failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Claim profits from investment pool (returns txHash)
   */
  async claimProfit(): Promise<string> {
    if (!this.investmentPoolContract) {
      throw new Error('Pool contract not initialized');
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const txOverrides = await this.getTxOverrides();
      const tx = await (this.investmentPoolContract as any).claimProfit(txOverrides);
      const receipt = await tx.wait();
      return receipt.hash;
    } catch (error: any) {
      this.error.set(error.message || 'Claim failed');
      throw error;
    } finally {
      this.isLoading.set(false);
    }
  }

  // ==================== Utility Methods ====================

  /**
   * Get all contract addresses
   */
  getContractAddresses(): ContractAddresses {
    return environment.contracts;
  }

  /**
   * Check if contracts are initialized
   */
  areContractsInitialized(): boolean {
    return !!(
      this.udinTokenContract &&
      this.bankContract &&
      this.investmentPoolContract
    );
  }

  /**
   * Reinitialize contracts (useful after wallet connection)
   */
  async reinitializeContracts(): Promise<void> {
    await this.initializeContracts();
  }
}
