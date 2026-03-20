import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransferSectionComponent } from './transfer-section.component';
import { TransferService } from '../../services/transfer.service';
import { WalletService } from '@core/services/wallet/wallet.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { signal, computed } from '@angular/core';
import { TransferModalComponent } from '../transfer-modal/transfer-modal.component';

describe('TransferSectionComponent', () => {
  let component: TransferSectionComponent;
  let fixture: ComponentFixture<TransferSectionComponent>;
  let mockTransferService: jasmine.SpyObj<TransferService>;
  let mockWalletService: jasmine.SpyObj<WalletService>;
  let mockNotificationService: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    // Create mock services
    mockTransferService = jasmine.createSpyObj('TransferService', [
      'validateTransfer',
      'isValidAddress',
      'truncateAddress',
      'calculatePercentage',
      'formatAmount',
    ], {
      isTransferring: signal(false),
      isValidating: signal(false),
      userBalance: computed(() => '1000'),
      recentTransfers: signal(['0x1234567890123456789012345678901234567890']),
    });

    mockWalletService = jasmine.createSpyObj('WalletService', [], {
      address: signal('0x1234567890123456789012345678901234567890'),
      tokenBalance: signal('1000'),
    });

    mockNotificationService = jasmine.createSpyObj('NotificationService', ['showError', 'showSuccess']);

    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FormsModule,
        TransferSectionComponent,
      ],
      providers: [
        { provide: TransferService, useValue: mockTransferService },
        { provide: WalletService, useValue: mockWalletService },
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TransferSectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty transfer request', () => {
    const request = component.transferRequest();
    expect(request.to).toBe('');
    expect(request.amount).toBe('');
    expect(request.notes).toBe('');
  });

  it('should validate address on input', () => {
    mockTransferService.isValidAddress.and.returnValue(true);

    component.transferRequest.update(req => ({ ...req, to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0' }));
    component.validateAddress();

    expect(component.addressValid()).toBe(true);
    expect(component.addressError()).toBe('');
  });

  it('should show error for invalid address', () => {
    mockTransferService.isValidAddress.and.returnValue(false);

    component.transferRequest.update(req => ({ ...req, to: 'invalid-address' }));
    component.validateAddress();

    expect(component.addressValid()).toBe(false);
    expect(component.addressError()).toContain('Invalid Ethereum address');
  });

  it('should validate amount on input', () => {
    component.transferRequest.update(req => ({ ...req, amount: '100' }));
    component.validateAmount();

    expect(component.amountError()).toBe('');
  });

  it('should show error for invalid amount', () => {
    component.transferRequest.update(req => ({ ...req, amount: '0' }));
    component.validateAmount();

    expect(component.amountError()).toContain('Amount must be greater than 0');
  });

  it('should set MAX amount correctly', () => {
    mockTransferService.calculatePercentage.and.returnValue('1000.00');

    component.setMaxAmount();
    fixture.detectChanges();

    expect(component.transferRequest().amount).toBe('1000.00');
  });

  it('should set 50% amount correctly', () => {
    mockTransferService.calculatePercentage.and.returnValue('500.00');

    component.setHalfAmount();
    fixture.detectChanges();

    expect(component.transferRequest().amount).toBe('500.00');
  });

  it('should not enable transfer when form is invalid', () => {
    component.transferRequest.update(req => ({ ...req, to: '', amount: '' }));

    expect(component.canTransfer()).toBe(false);
  });

  it('should enable transfer when form is valid', () => {
    component.transferRequest.update(req => ({
      ...req,
      to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
      amount: '100',
    }));
    component.addressValid.set(true);
    component.addressError.set('');
    component.amountError.set('');

    expect(component.canTransfer()).toBe(true);
  });

  it('should select address from recent addresses', () => {
    const address = '0x1234567890123456789012345678901234567890';
    component.selectAddress(address);

    expect(component.transferRequest().to).toBe(address);
    expect(component.showRecentAddresses()).toBe(false);
  });

  it('should truncate address for display', () => {
    mockTransferService.truncateAddress.and.returnValue('0x742d...bEb0');

    const address = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
    const truncated = component.truncateAddress(address);

    expect(truncated).toBe('0x742d...bEb0');
  });

  it('should show recent addresses on focus', () => {
    component.transferRequest.update(req => ({ ...req, to: '' }));

    component.onAddressFocus();

    expect(component.showRecentAddresses()).toBe(true);
  });
});
