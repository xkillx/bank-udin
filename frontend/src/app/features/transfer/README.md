# Transfer Component

## Overview

The Transfer Component enables users to send UDIN tokens from their wallet to other Ethereum addresses. It provides a user-friendly interface with validation, confirmation modal, and transaction tracking.

## Features

- ✅ Real-time address validation (Ethereum checksum format)
- ✅ Amount validation with balance checking
- ✅ Quick action buttons (MAX, 50%)
- ✅ Recent addresses dropdown
- ✅ Transfer confirmation modal with security warnings
- ✅ Loading states during transaction processing
- ✅ Success/error notifications
- ✅ Transaction history integration
- ✅ Mobile responsive design
- ✅ Dark mode support

## Installation

The Transfer Component is already integrated into the Bank Udin frontend. No additional installation is required.

## Usage

### Basic Implementation

```typescript
import { TransferSectionComponent } from '@features/transfer';

// In your component template
<app-transfer-section />
```

### Standalone Usage

```typescript
import { Component } from '@angular/core';
import { TransferSectionComponent } from '@features/transfer';

@Component({
  selector: 'app-my-page',
  standalone: true,
  imports: [TransferSectionComponent],
  template: `
    <div class="my-page">
      <h1>Send UDIN</h1>
      <app-transfer-section />
    </div>
  `,
})
export class MyPageComponent {}
```

### With Custom Configuration

```typescript
import { TransferService } from '@features/transfer/services/transfer.service';

@Component({
  // ...
})
export class MyComponent {
  private transferService = inject(TransferService);

  async makeTransfer() {
    const request: TransferRequest = {
      to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
      amount: '100',
      notes: 'Payment for services',
      saveAddress: true,
    };

    try {
      const result = await this.transferService.executeTransfer(request);
      console.log('Transfer successful:', result);
    } catch (error) {
      console.error('Transfer failed:', error);
    }
  }
}
```

## Components

### TransferSectionComponent

Main component for the transfer form. Includes:
- Address input with validation
- Amount input with MAX/50% buttons
- Recent addresses dropdown
- Notes field (optional)
- Security warning

#### Inputs

None (uses internal state management)

#### Outputs

None (uses TransferModalComponent for confirmation)

### TransferModalComponent

Confirmation modal for transfer execution.

#### Inputs

- `transferRequest`: TransferRequest - The transfer request to confirm

#### Outputs

- `close`: void - Emitted when modal is closed
- `confirm`: TransferConfirmation - Emitted when transfer is confirmed

## Services

### TransferService

Business logic for transfers.

#### Methods

##### `validateTransfer(request: TransferRequest): Promise<TransferValidationError[]>`

Validates a transfer request.

**Parameters:**
- `request` - TransferRequest object

**Returns:**
- Promise resolving to array of validation errors (empty if valid)

**Example:**
```typescript
const errors = await this.transferService.validateTransfer({
  to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
  amount: '100',
});

if (errors.length === 0) {
  // Proceed with transfer
}
```

##### `executeTransfer(request: TransferRequest): Promise<TransferConfirmation>`

Executes a transfer transaction.

**Parameters:**
- `request` - TransferRequest object

**Returns:**
- Promise resolving to TransferConfirmation with transaction details

**Example:**
```typescript
try {
  const confirmation = await this.transferService.executeTransfer({
    to: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    amount: '100',
  });
  console.log('Transaction hash:', confirmation.txHash);
} catch (error) {
  console.error('Transfer failed:', error);
}
```

##### `isValidAddress(address: string): boolean`

Validates Ethereum address format.

**Parameters:**
- `address` - Address string to validate

**Returns:**
- `true` if valid, `false` otherwise

##### `truncateAddress(address: string): string`

Truncates address for display.

**Parameters:**
- `address` - Full address string

**Returns:**
- Truncated address (e.g., "0x742d...bEb0")

##### `formatAmount(amount: string): string`

Formats amount with UDIN label.

**Parameters:**
- `amount` - Amount string

**Returns:**
- Formatted string (e.g., "100.00 UDIN")

##### `calculatePercentage(percentage: number): string`

Calculates percentage of user's balance.

**Parameters:**
- `percentage` - Percentage to calculate (0-100)

**Returns:**
- Calculated amount string

**Example:**
```typescript
const half = this.transferService.calculatePercentage(50); // 50% of balance
const max = this.transferService.calculatePercentage(100); // 100% of balance
```

## Models

### TransferRequest

```typescript
interface TransferRequest {
  to: string;           // Recipient address (0x...)
  amount: string;       // Amount to transfer (in UDIN, not wei)
  notes?: string;       // Optional notes/label
  saveAddress?: boolean; // Add to address book
}
```

### TransferConfirmation

```typescript
interface TransferConfirmation {
  to: string;           // Full recipient address
  toTruncated: string;  // Truncated address for display
  amount: string;       // Amount in UDIN
  amountFormatted: string; // Formatted amount with label
  estimatedGas?: string; // Estimated gas cost
  txHash?: string;      // Transaction hash
  timestamp: Date;      // When the transfer was initiated
}
```

### TransferValidationError

```typescript
interface TransferValidationError {
  field: 'to' | 'amount';
  message: string;
  isValid: boolean;
}
```

## Styling

The component uses CSS variables for theming:

```scss
--primary: #10b981;           // Emerald green
--primary-hover: #059669;
--card-bg: #2d2d2d;
--background: #1a1a1a;
--text-primary: #ffffff;
--text-secondary: #a0a0a0;
--border-color: #404040;
```

## Testing

### Unit Tests

Run unit tests for the Transfer Service:

```bash
ng test --include='**/transfer/services/transfer.service.spec.ts'
```

Run unit tests for the Transfer Section Component:

```bash
ng test --include='**/transfer/components/transfer-section/transfer-section.component.spec.ts'
```

### Integration Tests

Test the transfer flow:

1. Connect wallet
2. Enter valid recipient address
3. Enter valid amount
4. Click "Continue to Transfer"
5. Verify confirmation modal shows correct details
6. Confirm transfer
7. Verify success notification
8. Check transaction history

## Security Considerations

- ✅ Address format validation (EIP-55)
- ✅ Amount validation (positive, sufficient balance)
- ✅ Prevention of self-transfers
- ✅ Irreversible transaction warnings
- ✅ Recent addresses stored locally only
- ✅ No sensitive data logging

## Browser Compatibility

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support
- Mobile browsers: ✅ Full support

## Dependencies

- Angular 19+
- ethers.js v6+
- Tailwind CSS (for styling)
- WalletService (for wallet connection)
- ContractsService (for blockchain interaction)
- TransactionHistoryService (for transaction tracking)
- NotificationService (for user feedback)

## Troubleshooting

### Transfer fails with "Invalid address"

Ensure the recipient address:
- Starts with "0x"
- Is 42 characters long
- Contains only hexadecimal characters (0-9, a-f, A-F)

### Transfer fails with "Insufficient balance"

Check that:
- You have sufficient UDIN tokens in your wallet
- You're not trying to transfer more than your available balance
- The balance has been refreshed after claiming from faucet

### Transfer is stuck on "Processing"

- Wait for the transaction to be mined (may take 10-30 seconds)
- Check PolygonScan for transaction status
- Ensure you're on the correct network (Polygon Amoy testnet)

### Recent addresses not showing

- Check browser's localStorage is enabled
- Verify you've made previous transfers
- Try clearing browser cache

## Future Enhancements

Potential improvements for future versions:

- [ ] ENS domain support (transfer to "name.eth")
- [ ] Address book with custom names
- [ ] QR code scanner for mobile
- [ ] Transaction memo/notes on-chain
- [ ] Recurring transfers
- [ ] Multi-send functionality
- [ ] Transfer history with search/filter

## Support

For issues or questions:

1. Check the console for error messages
2. Verify wallet is connected to Polygon Amoy
3. Ensure sufficient UDIN balance
4. Review transaction history on PolygonScan

## License

This component is part of the Bank Udin project.
