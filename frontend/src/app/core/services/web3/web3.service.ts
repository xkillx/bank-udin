import { inject, Injectable, signal } from '@angular/core';
import { BrowserProvider, JsonRpcSigner } from 'ethers';
import { fromEvent, Observable } from 'rxjs';
import { filter } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { NotificationService } from '../notifications/notification.service';

export interface WalletConnectionState {
  isConnected: boolean;
  address: string | null;
  chainId: number | null;
  isCorrectNetwork: boolean;
  error: string | null;
}

// MetaMask error codes
export enum WalletErrorCode {
  USER_REJECTED = 4001,
  UNAUTHORIZED = 4100,
  UNSUPPORTED_METHOD = 4200,
  DISCONNECTED = 4900,
  CHAIN_DISCONNECTED = 4901,
}

export const WALLET_ERROR_MESSAGES: Record<number, string> = {
  [WalletErrorCode.USER_REJECTED]: 'Connection request was rejected. Please approve the connection in your wallet.',
  [WalletErrorCode.UNAUTHORIZED]: 'Please unlock your wallet and try again.',
  [WalletErrorCode.UNSUPPORTED_METHOD]: 'Your wallet does not support this action. Please try using MetaMask.',
  [WalletErrorCode.DISCONNECTED]: 'Wallet disconnected. Please reconnect to continue.',
  [WalletErrorCode.CHAIN_DISCONNECTED]: 'Network disconnected. Please check your internet connection.',
};

@Injectable({
  providedIn: 'root',
})
export class Web3Service {
  private provider: BrowserProvider | null = null;
  private signer: JsonRpcSigner | null = null;
  private notificationService = inject(NotificationService);

  // Signals for reactive state management
  readonly connectionState = signal<WalletConnectionState>({
    isConnected: false,
    address: null,
    chainId: null,
    isCorrectNetwork: false,
    error: null,
  });

  readonly isConnecting = signal(false);

  private readonly STORAGE_KEY = 'bank-udin:last-connected';
  private readonly RECONNECT_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  constructor() {
    this.checkExistingConnection();
    this.setupEventListeners();
    this.attemptAutoReconnect();
  }

  /**
   * Check if wallet is already connected on page load
   */
  private async checkExistingConnection(): Promise<void> {
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      try {
        const provider = new BrowserProvider((window as any).ethereum);
        const accounts = await provider.listAccounts();

        if (accounts.length > 0) {
          this.provider = provider;
          this.signer = await provider.getSigner();
          const address = await this.signer.getAddress();
          const network = await provider.getNetwork();

          this.connectionState.set({
            isConnected: true,
            address,
            chainId: Number(network.chainId),
            isCorrectNetwork: Number(network.chainId) === environment.chainId,
            error: null,
          });

          // Save to localStorage
          this.saveConnectionToStorage(address);
        }
      } catch (error) {
        console.error('Error checking existing connection:', error);
      }
    }
  }

  /**
   * Attempt to auto-reconnect from localStorage
   */
  private attemptAutoReconnect(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) {
        return;
      }

      const { address, timestamp } = JSON.parse(stored);
      const hoursSince = Date.now() - timestamp;

      // Only auto-reconnect if within 24 hours
      if (hoursSince < this.RECONNECT_DURATION_MS) {
        // Silently attempt to reconnect
        this.connect().catch(() => {
          // Silent fail - user can connect manually
          console.log('Auto-reconnect failed, awaiting manual connection');
        });
      } else {
        // Clear old connection data
        localStorage.removeItem(this.STORAGE_KEY);
      }
    } catch (error) {
      console.error('Error during auto-reconnect:', error);
    }
  }

  /**
   * Save connection info to localStorage
   */
  private saveConnectionToStorage(address: string): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify({
          address,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error('Error saving connection to storage:', error);
    }
  }

  /**
   * Setup event listeners for wallet events
   */
  private setupEventListeners(): void {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      return;
    }

    const ethereum = (window as any).ethereum;

    // Listen for account changes
    ethereum.on('accountsChanged', (accounts: string[]) => {
      if (accounts.length === 0) {
        this.disconnect();
      } else {
        this.updateConnectionState();
      }
    });

    // Listen for chain changes
    ethereum.on('chainChanged', async () => {
      // Update connection state instead of reloading
      await this.updateConnectionState();
    });

    // Listen for disconnect
    ethereum.on('disconnect', () => {
      this.disconnect();
    });
  }

  /**
   * Connect wallet using MetaMask or other Web3 provider
   */
  async connect(): Promise<void> {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      const errorMsg = 'No Web3 wallet detected. Please install MetaMask or another Web3 wallet.';
      this.notificationService.error(errorMsg);
      this.connectionState.update((state) => ({
        ...state,
        error: errorMsg,
      }));
      throw new Error('No Web3 wallet found');
    }

    try {
      this.isConnecting.set(true);

      // Request account access
      this.provider = new BrowserProvider((window as any).ethereum);
      await this.provider.send('eth_requestAccounts', []);

      this.signer = await this.provider.getSigner();
      const address = await this.signer.getAddress();
      const network = await this.provider.getNetwork();
      const chainId = Number(network.chainId);

      this.connectionState.set({
        isConnected: true,
        address,
        chainId,
        isCorrectNetwork: chainId === environment.chainId,
        error: null,
      });

      // Save connection to localStorage for auto-reconnect
      this.saveConnectionToStorage(address);

      // Show success notification
      this.notificationService.success('Wallet connected successfully!');

      // Switch to correct network if needed
      if (chainId !== environment.chainId) {
        await this.switchNetwork(environment.chainId);
      }
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      const userMessage = this.getErrorMessage(error);
      this.notificationService.error(userMessage);
      this.connectionState.update((state) => ({
        ...state,
        error: userMessage,
      }));
      throw error;
    } finally {
      this.isConnecting.set(false);
    }
  }

  /**
   * Get user-friendly error message from wallet error
   */
  private getErrorMessage(error: any): string {
    // Check if it's a known MetaMask error code
    if (error.code && WALLET_ERROR_MESSAGES[error.code]) {
      return WALLET_ERROR_MESSAGES[error.code];
    }

    // Handle specific error messages
    if (error.message?.includes('user rejected')) {
      return WALLET_ERROR_MESSAGES[WalletErrorCode.USER_REJECTED];
    }

    if (error.message?.includes('already processing')) {
      return 'Please wait for the previous request to complete.';
    }

    // Default error message
    return error.message || 'Failed to connect wallet. Please try again.';
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    this.provider = null;
    this.signer = null;

    // Clear localStorage
    localStorage.removeItem('bank-udin:last-connected');

    this.connectionState.set({
      isConnected: false,
      address: null,
      chainId: null,
      isCorrectNetwork: false,
      error: null,
    });

    this.notificationService.info('Wallet disconnected');
  }

  /**
   * Switch to a different network
   */
  async switchNetwork(targetChainId: number): Promise<void> {
    if (!this.provider) {
      throw new Error('No provider available');
    }

    try {
      this.notificationService.info('Switching to Polygon Amoy testnet...');
      await this.provider.send('wallet_switchEthereumChain', [
        { chainId: `0x${targetChainId.toString(16)}` },
      ]);
      this.notificationService.success('Switched to Polygon Amoy testnet!');
    } catch (error: any) {
      // If network doesn't exist in wallet, add it then switch
      if (error.code === 4902) {
        this.notificationService.info('Adding Polygon Amoy testnet to your wallet...');
        await this.addNetwork(targetChainId);

        // Try switching again after adding
        try {
          await this.provider.send('wallet_switchEthereumChain', [
            { chainId: `0x${targetChainId.toString(16)}` },
          ]);
          this.notificationService.success('Switched to Polygon Amoy testnet!');
        } catch (switchError: any) {
          // User might have rejected the switch prompt
          if (switchError.code === 4001) {
            this.notificationService.warning('Network switch was rejected. Please switch manually to Polygon Amoy.');
          } else {
            this.notificationService.error('Failed to switch after adding network. Please try manually.');
          }
          throw switchError;
        }
      } else {
        this.notificationService.error('Failed to switch network. Please try manually.');
        throw error;
      }
    }
  }

  /**
   * Add network to wallet
   */
  private async addNetwork(chainId: number): Promise<void> {
    if (!this.provider) {
      throw new Error('No provider available');
    }

    const networkParams: any = {
      chainId: `0x${chainId.toString(16)}`,
      chainName: 'Polygon Amoy Testnet',
      nativeCurrency: {
        name: 'MATIC',
        symbol: 'MATIC',
        decimals: 18,
      },
      rpcUrls: [environment.rpc.polygonAmoy],
      blockExplorerUrls: [environment.blockExplorer],
    };

    try {
      await this.provider.send('wallet_addEthereumChain', [networkParams]);
    } catch (error: any) {
      // User rejected the add network request
      if (error.code === 4001) {
        this.notificationService.warning('Network addition was rejected. Please add Polygon Amoy manually.');
      }
      throw error;
    }
  }

  /**
   * Update connection state after account/chain changes
   */
  private async updateConnectionState(): Promise<void> {
    if (!this.provider || !this.signer) {
      return;
    }

    try {
      const address = await this.signer.getAddress();
      const network = await this.provider.getNetwork();

      this.connectionState.set({
        isConnected: true,
        address,
        chainId: Number(network.chainId),
        isCorrectNetwork: Number(network.chainId) === environment.chainId,
        error: null,
      });
    } catch (error) {
      console.error('Error updating connection state:', error);
    }
  }

  /**
   * Get the current provider
   */
  getProvider(): BrowserProvider | null {
    return this.provider;
  }

  /**
   * Get the current signer
   */
  getSigner(): JsonRpcSigner | null {
    return this.signer;
  }

  /**
   * Check if Web3 is available
   */
  isWeb3Available(): boolean {
    return typeof window !== 'undefined' && !!(window as any).ethereum;
  }

  /**
   * Observable for account changes
   */
  onAccountsChanged(): Observable<string[]> {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('No Web3 wallet available');
    }

    return fromEvent((window as any).ethereum, 'accountsChanged').pipe(
      filter((accounts: any) => Array.isArray(accounts))
    ) as Observable<string[]>;
  }

  /**
   * Observable for chain changes
   */
  onChainChanged(): Observable<string> {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('No Web3 wallet available');
    }

    return fromEvent((window as any).ethereum, 'chainChanged') as Observable<string>;
  }
}

// Extend Window interface to include ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}
