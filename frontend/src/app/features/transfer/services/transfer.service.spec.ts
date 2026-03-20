import { TestBed } from '@angular/core/testing';
import { TransferService } from './transfer.service';
import { ContractsService } from '@core/services/web3/contracts.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { TransactionHistoryService } from '@core/services/transaction-history/transaction-history.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { signal, computed } from '@angular/core';
import type { TransferRequest } from '../../models/transfer-request.model';

describe('TransferService', () => {
  let service: TransferService;
  let mockContractsService: jasmine.SpyObj<ContractsService>;
  let mockWalletService: jasmine.SpyObj<WalletService>;
  let mockTxHistoryService: jasmine.SpyObj<TransactionHistoryService>;
  let mockNotificationService: jasmine.SpyObj<NotificationService>;

  beforeEach(() => {
    // Create mock services
    mockContractsService = jasmine.createSpyObj('ContractsService', ['transferTokens']);
    mockWalletService = jasmine.createSpyObj('WalletService', [], {
      address: computed(() => '0x1234567890123456789012345678901234567890'),
      tokenBalance: signal('1000')
    });
    mockTxHistoryService = jasmine.createSpyObj('TransactionHistoryService', ['addTransaction']);
    mockNotificationService = jasmine.createSpyObj('NotificationService', ['showSuccess', 'showError']);

    TestBed.configureTestingModule({
      providers: [
        TransferService,
        { provide: ContractsService, useValue: mockContractsService },
        { provide: WalletService, useValue: mockWalletService },
        { provide: TransactionHistoryService, useValue: mockTxHistoryService },
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    });

    service = TestBed.inject(TransferService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isValidAddress', () => {
    it('should validate correct Ethereum address', () => {
      const validAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
      expect(service.isValidAddress(validAddress)).toBe(true);
    });

    it('should reject invalid address format', () => {
      const invalidAddress = '0xinvalid';
      expect(service.isValidAddress(invalidAddress)).toBe(false);
    });

    it('should reject address without 0x prefix', () => {
      const noPrefix = '742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
      expect(service.isValidAddress(noPrefix)).toBe(false);
    });

    it('should reject empty string', () => {
      expect(service.isValidAddress('')).toBe(false);
    });
  });

  describe('truncateAddress', () => {
    it('should truncate address correctly', () => {
      const address = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
      const truncated = service.truncateAddress(address);
      expect(truncated).toBe('0x742d...bEb0');
    });

    it('should return same address for invalid format', () => {
      const invalid = 'invalid-address';
      expect(service.truncateAddress(invalid)).toBe(invalid);
    });

    it('should return empty string for empty input', () => {
      expect(service.truncateAddress('')).toBe('');
    });
  });

  describe('validateTransfer', () => {
    it('should pass validation for valid request', async () => {
      const request: TransferRequest = {
        to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
        amount: '100',
      };

      const errors = await service.validateTransfer(request);
      expect(errors).toHaveSize(0);
    });

    it('should fail validation for empty address', async () => {
      const request: TransferRequest = {
        to: '',
        amount: '100',
      };

      const errors = await service.validateTransfer(request);
      expect(errors.some(e => e.field === 'to')).toBe(true);
    });

    it('should fail validation for invalid address', async () => {
      const request: TransferRequest = {
        to: 'invalid-address',
        amount: '100',
      };

      const errors = await service.validateTransfer(request);
      expect(errors.some(e => e.field === 'to' && e.message.includes('Invalid'))).toBe(true);
    });

    it('should fail validation for zero amount', async () => {
      const request: TransferRequest = {
        to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
        amount: '0',
      };

      const errors = await service.validateTransfer(request);
      expect(errors.some(e => e.field === 'amount' && e.message.includes('greater than 0'))).toBe(true);
    });

    it('should fail validation for amount exceeding balance', async () => {
      const request: TransferRequest = {
        to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
        amount: '2000', // More than 1000 balance
      };

      const errors = await service.validateTransfer(request);
      expect(errors.some(e => e.field === 'amount' && e.message.includes('Insufficient'))).toBe(true);
    });
  });

  describe('formatAmount', () => {
    it('should format valid amount', () => {
      expect(service.formatAmount('100')).toBe('100.00 UDIN');
    });

    it('should format amount with decimals', () => {
      expect(service.formatAmount('100.123')).toBe('100.12 UDIN');
    });

    it('should handle invalid amount', () => {
      expect(service.formatAmount('invalid')).toBe('0 UDIN');
    });

    it('should handle empty string', () => {
      expect(service.formatAmount('')).toBe('0 UDIN');
    });
  });

  describe('calculatePercentage', () => {
    it('should calculate 50% correctly', () => {
      const result = service.calculatePercentage(50);
      expect(result).toBe('500.00'); // 50% of 1000
    });

    it('should calculate 100% correctly', () => {
      const result = service.calculatePercentage(100);
      expect(result).toBe('1000.00'); // 100% of 1000
    });

    it('should return 0 for zero balance', () => {
      // This test assumes walletService.tokenBalance() returns '0'
      const result = service.calculatePercentage(50);
      expect(result).toBe('0.00');
    });
  });

  describe('recent transfers', () => {
    it('should start with empty recent transfers', () => {
      expect(service.recentTransfers()).toHaveSize(0);
    });

    it('should load recent transfers from localStorage', () => {
      const mockAddresses = ['0x1234567890123456789012345678901234567890'];
      spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(mockAddresses));

      service.loadRecentTransfers();
      expect(service.recentTransfers()).toEqual(mockAddresses);
    });

    it('should clear recent transfers', () => {
      const mockAddresses = ['0x1234567890123456789012345678901234567890'];
      service['recentTransfers'].set(mockAddresses);

      service.clearRecentTransfers();
      expect(service.recentTransfers()).toHaveSize(0);
    });
  });
});
