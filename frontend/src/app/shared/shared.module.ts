import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

// Components
import { WalletConnectorComponent } from './components/wallet-connector/wallet-connector.component';
import { LoadingSpinnerComponent } from './components/loading-spinner/loading-spinner.component';
import { FaucetComponent } from './components/faucet/faucet.component';
import { FaucetModalComponent } from './components/faucet-modal/faucet-modal.component';

// Pipes
import { AddressPipe } from './pipes/address.pipe';
import { AmountPipe } from './pipes/amount.pipe';
import { DollarPipe } from './pipes/dollar.pipe';

@NgModule({
  declarations: [
    WalletConnectorComponent,
    LoadingSpinnerComponent,
    FaucetComponent,
    FaucetModalComponent,
    AddressPipe,
    AmountPipe,
    DollarPipe,
  ],
  imports: [
    CommonModule,
  ],
  exports: [
    WalletConnectorComponent,
    LoadingSpinnerComponent,
    FaucetComponent,
    FaucetModalComponent,
    AddressPipe,
    AmountPipe,
    DollarPipe,
  ],
})
export class SharedModule {
}
