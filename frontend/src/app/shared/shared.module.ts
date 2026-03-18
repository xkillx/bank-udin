import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

// Components
import { WalletConnectorComponent } from './components/wallet-connector/wallet-connector.component';
import { LoadingSpinnerComponent } from './components/loading-spinner/loading-spinner.component';

// Pipes
import { AddressPipe } from './pipes/address.pipe';
import { AmountPipe } from './pipes/amount.pipe';
import { DollarPipe } from './pipes/dollar.pipe';

@NgModule({
  declarations: [
    WalletConnectorComponent,
    LoadingSpinnerComponent,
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
    AddressPipe,
    AmountPipe,
    DollarPipe,
  ],
})
export class SharedModule {
}
