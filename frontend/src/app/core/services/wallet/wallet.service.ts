import { inject, Injectable, signal, computed, effect } from '@angular/core';
import { Web3Service } from '../web3/web3.service';
import { ContractsService } from '../web3/contracts.service';
import type { Account, WalletInfo } from '../../models/account.model';

@Injectable({
  providedIn: 'root',
})
export class WalletService {
  private web3Service = inject(Web3Service);
  private contractsService = inject(ContractsService);

  // Core wallet state (read-only signals from Web3Service)
  readonly isConnected = computed(() => this.web3Service.connectionState().isConnected);
  readonly address = computed(() => this.web3Service.connectionState().address);
  readonly chainId = computed(() => this.web3Service.connectionState().chainId);
  readonly isCorrectNetwork = computed(() => this.web3Service.connectionState().isCorrectNetwork);
  readonly isConnecting = computed(() => this.web3Service.isConnecting());

  // Balances and account information
  readonly tokenBalance = signal<string>('0');
  readonly bankBalance = signal<string>('0');
  readonly stakedBalance = signal<string>('0');
  readonly availableProfits = signal<string>('0');
  readonly poolShare = signal<number>(0);
  readonly isLoadingBalances = signal<boolean>(false);

  // Computed account information
  readonly account = computed<Account>(() => ({
    address: this.address() || '',
    balance: this.tokenBalance(),
    bankBalance: this.bankBalance(),
    investmentBalance: this.stakedBalance(),
    profitAvailable: this.availableProfits(),
    poolShare: this.poolShare(),
  }));

  readonly walletInfo = computed<WalletInfo>(() => ({
    address: this.address() || '',
    chainId: this.chainId() || 0,
    balance: this.tokenBalance(),
    isConnected: this.isConnected(),
  }));

  // Derived computed values
  readonly totalAssets = computed(() => {
    const token = parseFloat(this.tokenBalance()) || 0;
    const bank = parseFloat(this.bankBalance()) || 0;
    const staked = parseFloat(this.stakedBalance()) || 0;
    const profits = parseFloat(this.availableProfits()) || 0;
    return (token + bank + staked + profits).toFixed(2);
  });

  readonly displayName = computed(() => {
    const addr = this.address();
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  });

  constructor() {
    // Update balances when wallet connects
    effect(() => {
      if (this.isConnected() && this.address()) {
        this.refreshBalances();
      } else {
        this.resetBalances();
      }
    });
  }

  /**
   * Connect wallet
   */
  async connect(): Promise<void> {
    await this.web3Service.connect();
    await this.contractsService.reinitializeContracts();
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    this.web3Service.disconnect();
    this.resetBalances();
  }

  /**
   * Refresh all balances from blockchain
   */
  async refreshBalances(): Promise<void> {
    const addr = this.address();
    if (!addr || !this.isConnected()) {
      return;
    }

    this.isLoadingBalances.set(true);

    try {
      // Check if contracts are properly deployed (not placeholder addresses)
      const contractAddresses = this.contractsService.getContractAddresses();
      const isDeployed = (address: string) => address && address !== '0x0000000000000000000000000000000000000000';

      const [
        tokenBal,
        bankBal,
        stakedBal,
        profits,
      ] = await Promise.allSettled([
        this.contractsService.getTokenBalance(addr),
        isDeployed(contractAddresses.bank) ? this.contractsService.getBankBalance(addr) : Promise.resolve('0'),
        isDeployed(contractAddresses.investmentPool) ? this.contractsService.getStakedAmount(addr) : Promise.resolve('0'),
        isDeployed(contractAddresses.investmentPool) ? this.contractsService.getAvailableProfits(addr) : Promise.resolve('0'),
      ]);

      // Update balances with fallback to '0' if calls fail
      this.tokenBalance.set(tokenBal.status === 'fulfilled' ? tokenBal.value : '0');
      this.bankBalance.set(bankBal.status === 'fulfilled' ? bankBal.value : '0');
      this.stakedBalance.set(stakedBal.status === 'fulfilled' ? stakedBal.value : '0');
      this.availableProfits.set(profits.status === 'fulfilled' ? profits.value : '0');

      // Try to get pool share only if investment pool is deployed
      if (isDeployed(contractAddresses.investmentPool)) {
        try {
          const share = await this.contractsService.getPoolShare(addr);
          this.poolShare.set(share);
        } catch (error) {
          console.error('Error getting pool share:', error);
          this.poolShare.set(0);
        }
      } else {
        this.poolShare.set(0);
      }
    } catch (error) {
      console.error('Error refreshing balances:', error);
      // Set all to 0 on error
      this.resetBalances();
    } finally {
      this.isLoadingBalances.set(false);
    }
  }
        bankBal,
        stakedBal,
        profits,
        share,
      ] = await Promise.all([
        this.contractsService.getTokenBalance(addr),
        this.contractsService.getBankBalance(addr),
        this.contractsService.getStakedAmount(addr),
        this.contractsService.getAvailableProfits(addr),
        this.contractsService.getPoolShare(addr),
      ]);

      this.tokenBalance.set(tokenBal);
      this.bankBalance.set(bankBal);
      this.stakedBalance.set(stakedBal);
      this.availableProfits.set(profits);
      this.poolShare.set(share);
    } catch (error) {
      console.error('Error refreshing balances:', error);
    } finally {
      this.isLoadingBalances.set(false);
    }
  }

  /**
   * Reset all balances to zero
   */
  private resetBalances(): void {
    this.tokenBalance.set('0');
    this.bankBalance.set('0');
    this.stakedBalance.set('0');
    this.availableProfits.set('0');
    this.poolShare.set(0);
  }

  /**
   * Check if user has sufficient balance
   */
  hasSufficientBalance(amount: string, includeBank: boolean = false): boolean {
    const tokenBal = parseFloat(this.tokenBalance()) || 0;
    const bankBal = includeBank ? (parseFloat(this.bankBalance()) || 0) : 0;
    const required = parseFloat(amount) || 0;

    return (tokenBal + bankBal) >= required;
  }

  /**
   * Format balance for display
   */
  formatBalance(balance: string, decimals: number = 2): string {
    const num = parseFloat(balance) || 0;
    return num.toFixed(decimals);
  }

  /**
   * Get shortened address for display
   */
  shortenAddress(address: string, chars: number = 6): string {
    if (!address) return '';
    return `${address.slice(0, chars)}...${address.slice(-chars)}`;
  }

  /**
   * Check if action is allowed (connected + correct network)
   */
  canPerformActions(): boolean {
    return this.isConnected() && this.isCorrectNetwork();
  }

  /**
   * Get blockchain explorer URL for address
   */
  getExplorerUrl(type: 'address' | 'tx' = 'address', hash: string = ''): string {
    const baseUrl = 'https://amoy.polygonscan.com';
    const value = hash || this.address() || '';

    if (type === 'address') {
      return `${baseUrl}/address/${value}`;
    } else {
      return `${baseUrl}/tx/${value}`;
    }
  }
}
