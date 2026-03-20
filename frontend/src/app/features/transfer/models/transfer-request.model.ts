/**
 * Transfer Request Model
 * Represents a request to transfer UDIN tokens to another address
 */
export interface TransferRequest {
  to: string;           // Recipient address (0x...)
  amount: string;       // Amount to transfer (in UDIN, not wei)
  notes?: string;       // Optional notes/label for the transfer
  saveAddress?: boolean; // Add to address book
}

/**
 * Transfer Validation Error
 * Represents a validation error for a specific field
 */
export interface TransferValidationError {
  field: 'to' | 'amount';
  message: string;
  isValid: boolean;
}

/**
 * Transfer Confirmation
 * Represents the confirmation details for a transfer
 */
export interface TransferConfirmation {
  to: string;           // Full recipient address
  toTruncated: string;  // Truncated address for display
  amount: string;       // Amount in UDIN
  amountFormatted: string; // Formatted amount with label
  estimatedGas?: string; // Estimated gas cost
  txHash?: string;      // Transaction hash (after execution)
  timestamp: Date;      // When the transfer was initiated
}

/**
 * Address Book Entry
 * Represents a saved address in the user's address book
 */
export interface AddressBookEntry {
  address: string;
  name: string;
  notes?: string;
  lastUsed: Date;
}
