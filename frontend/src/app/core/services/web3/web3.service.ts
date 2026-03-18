import { inject, Injectable, signal } from '@angular/core';
import { BrowserProvider, JsonRpcSigner } from 'ethers';
import { fromEvent, Observable } from 'rxjs';
import { filter } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface WalletConnectionState {
  isConnected: boolean;
  address: string | null;
  chainId: number | null;
  isCorrectNetwork: boolean;
  error: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class Web3Service {
  private provider: BrowserProvider | null = null;
  private signer: JsonRpcSigner | null = null;

  // Signals for reactive state management
  readonly connectionState = signal<WalletConnectionState>({
    isConnected: false,
    address: null,
    chainId: null,
    isCorrectNetwork: false,
    error: null,
  });

  readonly isConnecting = signal(false);

  constructor() {
    this.checkExistingConnection();
    this.setupEventListeners();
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
        }
      } catch (error) {
        console.error('Error checking existing connection:', error);
      }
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
    ethereum.on('chainChanged', () => {
      window.location.reload();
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
      this.connectionState.update((state) => ({
        ...state,
        error: 'No Web3 wallet detected. Please install MetaMask or another Web3 wallet.',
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

      // Switch to correct network if needed
      if (chainId !== environment.chainId) {
        await this.switchNetwork(environment.chainId);
      }
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      this.connectionState.update((state) => ({
        ...state,
        error: error.message || 'Failed to connect wallet',
      }));
      throw error;
    } finally {
      this.isConnecting.set(false);
    }
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    this.provider = null;
    this.signer = null;
    this.connectionState.set({
      isConnected: false,
      address: null,
      chainId: null,
      isCorrectNetwork: false,
      error: null,
    });
  }

  /**
   * Switch to a different network
   */
  async switchNetwork(targetChainId: number): Promise<void> {
    if (!this.provider) {
      throw new Error('No provider available');
    }

    try {
      await this.provider.send('wallet_switchEthereumChain', [
        { chainId: `0x${targetChainId.toString(16)}` },
      ]);
    } catch (error: any) {
      // If network doesn't exist in wallet, add it
      if (error.code === 4902) {
        await this.addNetwork(targetChainId);
      } else {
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

    await this.provider.send('wallet_addEthereumChain', [networkParams]);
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
